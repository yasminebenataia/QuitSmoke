import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import func
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from ..security import get_current_user, hash_password, verify_password

router = APIRouter(prefix="/profile", tags=["profile"])

# backend/app/routes/profile.py -> backend/
BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOAD_ROOT = BASE_DIR / "uploads"
AVATAR_DIR = UPLOAD_ROOT / "avatars"
AVATAR_DIR.mkdir(parents=True, exist_ok=True)

MAX_AVATAR_BYTES = 2 * 1024 * 1024  # 2 Mo


def _detect_ext(data: bytes):
    """Vérifie le vrai format du fichier (et pas seulement son nom)."""
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    return None


def _delete_avatar_file(avatar_url):
    if avatar_url and avatar_url.startswith("/uploads/avatars/"):
        (AVATAR_DIR / Path(avatar_url).name).unlink(missing_ok=True)


@router.put("", response_model=schemas.UserOut)
def update_profile(
    data: schemas.ProfileUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    first = data.first_name.strip()
    last = data.last_name.strip()
    if not first:
        raise HTTPException(status_code=400, detail="Le prénom est obligatoire")

    email = data.email.lower()
    if email != user.email.lower():
        taken = (
            db.query(models.User)
            .filter(func.lower(models.User.email) == email, models.User.id != user.id)
            .first()
        )
        if taken:
            raise HTTPException(status_code=400, detail="Cet e-mail est déjà utilisé")
        user.email = email

    user.full_name = f"{first} {last}".strip()
    user.bio = (data.bio or "").strip() or None
    db.commit()
    db.refresh(user)
    return user


@router.post("/avatar", response_model=schemas.UserOut)
async def upload_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    data = await file.read(MAX_AVATAR_BYTES + 1)
    if len(data) > MAX_AVATAR_BYTES:
        raise HTTPException(status_code=413, detail="Image trop lourde (2 Mo maximum)")

    ext = _detect_ext(data)
    if not ext:
        raise HTTPException(status_code=400, detail="Format non supporté (JPG, PNG ou WebP)")

    filename = f"user_{user.id}_{uuid.uuid4().hex[:10]}{ext}"
    (AVATAR_DIR / filename).write_bytes(data)

    _delete_avatar_file(user.avatar_url)
    user.avatar_url = f"/uploads/avatars/{filename}"
    db.commit()
    db.refresh(user)
    return user


@router.delete("/avatar", response_model=schemas.UserOut)
def delete_avatar(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    _delete_avatar_file(user.avatar_url)
    user.avatar_url = None
    db.commit()
    db.refresh(user)
    return user


@router.put("/password")
def change_password(
    data: schemas.PasswordChange,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user),
):
    if not verify_password(data.current_password, user.hashed_password):
        raise HTTPException(status_code=400, detail="Mot de passe actuel incorrect")
    if data.current_password == data.new_password:
        raise HTTPException(status_code=400, detail="Le nouveau mot de passe doit être différent de l'ancien")
    user.hashed_password = hash_password(data.new_password)
    db.commit()
    return {"detail": "Mot de passe modifié"}