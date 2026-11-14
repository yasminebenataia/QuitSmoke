from datetime import date, datetime, time, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..database import get_db
from ..security import get_current_user, require_role
from ..services.demo_data import DEMO_SESSIONS
from ..services.summarizer import generate_summary

router = APIRouter(prefix="/history", tags=["history"])


def resolve_owner_id(current: models.User, addict_id: Optional[int], db: Session) -> int:
    """Fumeur : ses propres données. Proche : seulement s'il suit cette personne."""
    if current.role == "addict":
        return current.id
    if addict_id is None:
        raise HTTPException(status_code=400, detail="addict_id requis")
    link = (
        db.query(models.FollowLink)
        .filter_by(addict_id=addict_id, relative_id=current.id)
        .first()
    )
    if not link:
        raise HTTPException(status_code=403, detail="Tu ne suis pas cette personne")
    return addict_id


def _preview(session: models.ChatSession) -> str:
    first = next((m.content for m in session.messages if m.sender == "user"), "")
    return first if len(first) <= 110 else first[:107] + "…"


# ------------------------------------------------------------ Exemples
@router.post("/demo", status_code=201)
def load_demo(
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    already = db.query(models.ChatSession).filter_by(user_id=user.id, is_demo=True).count()
    if already:
        raise HTTPException(status_code=400, detail="Les conversations d'exemple sont déjà chargées")

    now = datetime.now()
    for d in DEMO_SESSIONS:
        if d["days_ago"] == 0:
            start = now - timedelta(minutes=90)
        else:
            start = (now - timedelta(days=d["days_ago"])).replace(
                hour=d["hour"], minute=d["minute"], second=0, microsecond=0
            )
        session = models.ChatSession(user_id=user.id, title=d["title"], started_at=start, is_demo=True)
        for i, (sender, content) in enumerate(d["messages"]):
            session.messages.append(
                models.Message(sender=sender, content=content, created_at=start + timedelta(minutes=i * 2))
            )
        session.summary = models.Summary(
            content=d["summary"], key_points=d["key_points"], created_at=start + timedelta(minutes=20)
        )
        db.add(session)
    db.commit()
    return {"created": len(DEMO_SESSIONS)}


@router.delete("/demo")
def remove_demo(
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),
):
    sessions = db.query(models.ChatSession).filter_by(user_id=user.id, is_demo=True).all()
    for s in sessions:
        db.delete(s)
    db.commit()
    return {"deleted": len(sessions)}


# ------------------------------------------------------------ Historique
@router.get("/sessions", response_model=list[schemas.SessionListItem])
def list_sessions(
    days: Optional[int] = Query(None, ge=1, le=365),
    date_from: Optional[date] = None,
    date_to: Optional[date] = None,
    addict_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current: models.User = Depends(get_current_user),
):
    owner_id = resolve_owner_id(current, addict_id, db)

    q = (
        db.query(models.ChatSession)
        .options(
            selectinload(models.ChatSession.messages),
            selectinload(models.ChatSession.summary),
        )
        .filter(models.ChatSession.user_id == owner_id)
    )

    if date_from or date_to:
        if date_from:
            q = q.filter(models.ChatSession.started_at >= datetime.combine(date_from, time.min))
        if date_to:
            q = q.filter(
                models.ChatSession.started_at
                < datetime.combine(date_to + timedelta(days=1), time.min)
            )
    elif days:
        since = datetime.combine(date.today() - timedelta(days=days - 1), time.min)
        q = q.filter(models.ChatSession.started_at >= since)

    sessions = q.order_by(models.ChatSession.started_at.desc()).all()

    return [
        {
            "id": s.id,
            "title": s.title,
            "started_at": s.started_at,
            "message_count": len(s.messages),
            "preview": _preview(s),
            "has_summary": s.summary is not None,
            "is_demo": s.is_demo,
        }
        for s in sessions
    ]


@router.get("/sessions/{session_id}", response_model=schemas.SessionDetail)
def get_session(
    session_id: int,
    addict_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current: models.User = Depends(get_current_user),
):
    owner_id = resolve_owner_id(current, addict_id, db)
    session = (
        db.query(models.ChatSession)
        .filter(models.ChatSession.id == session_id, models.ChatSession.user_id == owner_id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Conversation introuvable")
    return session


@router.post("/sessions/{session_id}/summary", response_model=schemas.SummaryOut)
def create_summary(
    session_id: int,
    force: bool = False,
    db: Session = Depends(get_db),
    user: models.User = Depends(require_role("addict")),   # le proche est en lecture seule
):
    session = (
        db.query(models.ChatSession)
        .filter(models.ChatSession.id == session_id, models.ChatSession.user_id == user.id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Conversation introuvable")
    if session.summary and not force:
        return session.summary
    if not session.messages:
        raise HTTPException(status_code=400, detail="Conversation vide")

    content, points = generate_summary(session.messages)
    if session.summary:
        session.summary.content = content
        session.summary.key_points = points
        session.summary.created_at = datetime.now()
    else:
        session.summary = models.Summary(content=content, key_points=points)

    db.commit()
    db.refresh(session)
    return session.summary