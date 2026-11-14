import logging
from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..security import require_role
from ..services.mailer import send_invitation_email

router = APIRouter(prefix="/family", tags=["family"])
logger = logging.getLogger("uvicorn.error")


def _try_send(user: models.User, inv: models.Invitation) -> bool:
    """Envoie l'e-mail d'invitation. Retourne False (sans planter) si l'envoi échoue."""
    try:
        send_invitation_email(inv.invitee_email, user.full_name, inv.relation)
        return True
    except Exception as exc:
        logger.error("Envoi d'e-mail impossible vers %s : %s: %s",
                     inv.invitee_email, type(exc).__name__, exc)
        return False


# ---------------------------------------------------------------- Fumeur
@router.post("/invitations", response_model=schemas.InvitationOut, status_code=201)
def invite(
    data: schemas.InviteIn,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    email = data.email.lower()

    if email == user.email.lower():
        raise HTTPException(status_code=400, detail="Tu ne peux pas t'inviter toi-même")

    existing = db.query(models.User).filter(func.lower(models.User.email) == email).first()
    if existing:
        if existing.role != "relative":
            raise HTTPException(
                status_code=400,
                detail="Cette personne a un compte « fumeur » : elle ne peut pas être invitée comme proche",
            )
        already = (
            db.query(models.FollowLink)
            .filter_by(addict_id=user.id, relative_id=existing.id)
            .first()
        )
        if already:
            raise HTTPException(status_code=400, detail="Cette personne te suit déjà")

    pending = (
        db.query(models.Invitation)
        .filter(
            models.Invitation.addict_id == user.id,
            func.lower(models.Invitation.invitee_email) == email,
            models.Invitation.status == "pending",
        )
        .first()
    )
    if pending:
        raise HTTPException(
            status_code=400,
            detail="Une invitation est déjà en attente pour cet e-mail (utilise « Renvoyer »)",
        )

    inv = models.Invitation(addict_id=user.id, invitee_email=email, relation=data.relation)
    db.add(inv)
    db.commit()
    db.refresh(inv)

    out = schemas.InvitationOut.model_validate(inv)
    out.email_sent = _try_send(user, inv)
    return out


@router.post("/invitations/{invitation_id}/resend", response_model=schemas.InvitationOut)
def resend_invitation(
    invitation_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    inv = (
        db.query(models.Invitation)
        .filter_by(id=invitation_id, addict_id=user.id, status="pending")
        .first()
    )
    if not inv:
        raise HTTPException(status_code=404, detail="Invitation introuvable")

    out = schemas.InvitationOut.model_validate(inv)
    out.email_sent = _try_send(user, inv)
    return out


@router.get("/invitations/sent", response_model=list[schemas.InvitationOut])
def sent_invitations(
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    return (
        db.query(models.Invitation)
        .filter(models.Invitation.addict_id == user.id)
        .order_by(models.Invitation.created_at.desc())
        .all()
    )


@router.delete("/invitations/{invitation_id}", status_code=204)
def cancel_invitation(
    invitation_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    inv = (
        db.query(models.Invitation)
        .filter_by(id=invitation_id, addict_id=user.id, status="pending")
        .first()
    )
    if not inv:
        raise HTTPException(status_code=404, detail="Invitation introuvable")
    db.delete(inv)
    db.commit()


@router.get("/relatives", response_model=list[schemas.RelativeOut])
def my_relatives(
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    rows = (
        db.query(models.FollowLink, models.User)
        .join(models.User, models.User.id == models.FollowLink.relative_id)
        .filter(models.FollowLink.addict_id == user.id)
        .order_by(models.FollowLink.created_at.desc())
        .all()
    )
    return [
        schemas.RelativeOut(
            relative_id=u.id, full_name=u.full_name, email=u.email,
            relation=link.relation, since=link.created_at,
        )
        for link, u in rows
    ]


@router.delete("/relatives/{relative_id}", status_code=204)
def remove_relative(
    relative_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    link = db.query(models.FollowLink).filter_by(addict_id=user.id, relative_id=relative_id).first()
    if not link:
        raise HTTPException(status_code=404, detail="Lien introuvable")
    db.delete(link)
    db.commit()


# ---------------------------------------------------------------- Proche
@router.get("/invitations/received", response_model=list[schemas.ReceivedInvitationOut])
def received_invitations(
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("relative")),
):
    rows = (
        db.query(models.Invitation, models.User)
        .join(models.User, models.User.id == models.Invitation.addict_id)
        .filter(
            func.lower(models.Invitation.invitee_email) == user.email.lower(),
            models.Invitation.status == "pending",
        )
        .order_by(models.Invitation.created_at.desc())
        .all()
    )
    return [
        schemas.ReceivedInvitationOut(
            id=inv.id, relation=inv.relation, status=inv.status,
            created_at=inv.created_at, addict_name=a.full_name, addict_email=a.email,
        )
        for inv, a in rows
    ]


def _pending_for(db: Session, invitation_id: int, user: models.User) -> models.Invitation:
    inv = db.get(models.Invitation, invitation_id)
    if not inv or inv.invitee_email.lower() != user.email.lower():
        raise HTTPException(status_code=404, detail="Invitation introuvable")
    if inv.status != "pending":
        raise HTTPException(status_code=400, detail="Cette invitation a déjà été traitée")
    return inv


@router.post("/invitations/{invitation_id}/accept")
def accept_invitation(
    invitation_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("relative")),
):
    inv = _pending_for(db, invitation_id, user)
    exists = db.query(models.FollowLink).filter_by(addict_id=inv.addict_id, relative_id=user.id).first()
    if not exists:
        db.add(models.FollowLink(addict_id=inv.addict_id, relative_id=user.id, relation=inv.relation))
    inv.status = "accepted"
    inv.responded_at = datetime.now()
    db.commit()
    return {"detail": "Invitation acceptée"}


@router.post("/invitations/{invitation_id}/decline")
def decline_invitation(
    invitation_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("relative")),
):
    inv = _pending_for(db, invitation_id, user)
    inv.status = "declined"
    inv.responded_at = datetime.now()
    db.commit()
    return {"detail": "Invitation refusée"}


@router.get("/following", response_model=list[schemas.FollowingOut])
def following(
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("relative")),
):
    rows = (
        db.query(models.FollowLink, models.User)
        .join(models.User, models.User.id == models.FollowLink.addict_id)
        .filter(models.FollowLink.relative_id == user.id)
        .order_by(models.FollowLink.created_at.desc())
        .all()
    )
    return [
        schemas.FollowingOut(
            addict_id=u.id, full_name=u.full_name, relation=link.relation, since=link.created_at
        )
        for link, u in rows
    ]