"""
Smart Lost & Found - Item & Auth Service
Point d'entrée principal de l'API FastAPI.
"""

import os
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.config import settings
from app.database import Base, engine
from app.models.item import Item
from app.models.user import User
from app.routers.items import router as items_router
from app.routers.auth import router as auth_router


def _ensure_column(table_name: str, column_name: str, column_definition: str) -> None:
    """Ajoute une colonne manquante de manière idempotente si la table existait déjà."""
    inspector = inspect(engine)
    if table_name in inspector.get_table_names():
        columns = {col["name"] for col in inspector.get_columns(table_name)}
        if column_name not in columns:
            with engine.begin() as conn:
                conn.execute(
                    text(f"ALTER TABLE {table_name} ADD COLUMN {column_name} {column_definition}")
                )


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Gestionnaire de cycle de vie de l'application FastAPI.
    Crée automatiquement les tables 'items' et 'users' dans MySQL au démarrage si elles n'existent pas.
    """
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    _ensure_column("items", "image_url", "VARCHAR(500) NULL")
    _ensure_column("users", "avatar_url", "VARCHAR(500) NULL")
    yield


# Initialisation de l'application FastAPI avec métadonnées pour Swagger UI
app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Microservice responsable de la gestion des objets perdus et trouvés, "
        "ainsi que de l'authentification des utilisateurs (JWT).\n\n"
        "Fonctionnalités :\n"
        "- Inscription & Connexion sécurisée (JWT / Bcrypt)\n"
        "- Enregistrer des objets perdus (LOST) et trouvés (FOUND)\n"
        "- Consulter la liste et le détail des objets\n"
        "- Mettre à jour les caractéristiques et le statut (PENDING, MATCHED, CLAIMED, ARCHIVED)\n"
        "- Supprimer une déclaration d'objet"
    ),
    version=settings.APP_VERSION,
    lifespan=lifespan
)

# Configuration CORS pour autoriser les requêtes du Frontend (React / Vite)
# et de l'API Gateway
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Inclusion des routeurs
app.include_router(auth_router)
app.include_router(items_router)


@app.get("/", tags=["Général"])
def read_root():
    """
    Point d'entrée racine : permet de vérifier que le microservice répond.
    """
    return {
        "service": settings.APP_NAME,
        "status": "running",
        "version": settings.APP_VERSION,
        "docs_url": "/docs"
    }


@app.get("/health", tags=["Monitoring"])
def health_check():
    """
    Endpoint de santé (Health Check) : utilisé pour surveiller l'état du service.
    """
    return {
        "status": "healthy",
        "database": "connected"
    }
