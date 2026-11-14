from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .database import Base, engine
from . import models  # noqa: F401  (nécessaire pour créer toutes les tables)
from .routes import auth, family, history, profile

Base.metadata.create_all(bind=engine)

app = FastAPI(title="QuitSmoke API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Photos de profil accessibles sur http://localhost:8000/uploads/avatars/...
app.mount("/uploads", StaticFiles(directory=profile.UPLOAD_ROOT), name="uploads")

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(history.router)
app.include_router(family.router)