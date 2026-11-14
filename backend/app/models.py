from sqlalchemy import (
    Boolean, Column, DateTime, ForeignKey, Integer, JSON, String, Text,
    UniqueConstraint, func, text,
)
from sqlalchemy.orm import relationship
from .database import Base


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(100), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False)   # "addict" ou "relative"
    bio = Column(String(300), nullable=True)
    avatar_url = Column(String(255), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    # Prénom / nom déduits de full_name : pas de colonne supplémentaire à gérer
    @property
    def first_name(self) -> str:
        return (self.full_name or "").strip().split(" ", 1)[0]

    @property
    def last_name(self) -> str:
        parts = (self.full_name or "").strip().split(" ", 1)
        return parts[1].strip() if len(parts) > 1 else ""


class ChatSession(Base):
    __tablename__ = "chat_sessions"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    title = Column(String(150), nullable=False, default="Conversation")
    started_at = Column(DateTime, server_default=func.now(), index=True)
    is_demo = Column(Boolean, nullable=False, default=False, server_default=text("false"))

    messages = relationship(
        "Message", back_populates="session",
        cascade="all, delete-orphan", order_by="Message.created_at",
    )
    summary = relationship(
        "Summary", back_populates="session", uselist=False, cascade="all, delete-orphan",
    )


class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id", ondelete="CASCADE"), index=True, nullable=False)
    sender = Column(String(10), nullable=False)      # "user" ou "assistant"
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    session = relationship("ChatSession", back_populates="messages")


class Summary(Base):
    __tablename__ = "summaries"
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id", ondelete="CASCADE"), unique=True, nullable=False)
    content = Column(Text, nullable=False)
    key_points = Column(JSON, default=list)
    created_at = Column(DateTime, server_default=func.now())

    session = relationship("ChatSession", back_populates="summary")


class Invitation(Base):
    __tablename__ = "invitations"
    id = Column(Integer, primary_key=True, index=True)
    addict_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    invitee_email = Column(String(255), index=True, nullable=False)
    relation = Column(String(30), nullable=False)
    status = Column(String(20), nullable=False, default="pending")  # pending / accepted / declined
    created_at = Column(DateTime, server_default=func.now())
    responded_at = Column(DateTime, nullable=True)


class FollowLink(Base):
    __tablename__ = "follow_links"
    id = Column(Integer, primary_key=True, index=True)
    addict_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    relative_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    relation = Column(String(30), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    __table_args__ = (UniqueConstraint("addict_id", "relative_id", name="uq_follow"),)