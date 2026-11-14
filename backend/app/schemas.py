from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


# ---------- Auth ----------
class RegisterIn(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)
    role: Literal["addict", "relative"]


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    full_name: str
    first_name: str = ""
    last_name: str = ""
    email: EmailStr
    role: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---------- Profil ----------
class ProfileUpdate(BaseModel):
    first_name: str = Field(min_length=1, max_length=50)
    last_name: str = Field(default="", max_length=50)
    email: EmailStr
    bio: Optional[str] = Field(default=None, max_length=300)


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8, max_length=128)


# ---------- Historique ----------
class MessageOut(BaseModel):
    id: int
    sender: str
    content: str
    created_at: datetime
    model_config = {"from_attributes": True}


class SummaryOut(BaseModel):
    id: int
    content: str
    key_points: Optional[List[str]] = None
    created_at: datetime
    model_config = {"from_attributes": True}


class SessionListItem(BaseModel):
    id: int
    title: str
    started_at: datetime
    message_count: int
    preview: str
    has_summary: bool
    is_demo: bool = False


class SessionDetail(BaseModel):
    id: int
    title: str
    started_at: datetime
    messages: List[MessageOut]
    summary: Optional[SummaryOut] = None
    model_config = {"from_attributes": True}


# ---------- Famille ----------
class InviteIn(BaseModel):
    email: EmailStr
    relation: Literal["Père", "Mère", "Sœur", "Frère", "Autre"]


class InvitationOut(BaseModel):
    id: int
    invitee_email: str
    relation: str
    status: str
    created_at: datetime
    email_sent: Optional[bool] = None 
    model_config = {"from_attributes": True}


class ReceivedInvitationOut(BaseModel):
    id: int
    relation: str
    status: str
    created_at: datetime
    addict_name: str
    addict_email: str


class RelativeOut(BaseModel):
    relative_id: int
    full_name: str
    email: str
    relation: str
    since: datetime


class FollowingOut(BaseModel):
    addict_id: int
    full_name: str
    relation: str
    since: datetime