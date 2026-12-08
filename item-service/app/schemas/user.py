"""
Schémas Pydantic pour l'inscription, la connexion et les profils utilisateurs.
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserRegister(BaseModel):
    """Données reçues lors de l'inscription (POST /api/auth/register)."""
    full_name: str = Field(..., min_length=2, max_length=120, description="Nom complet de l'utilisateur", examples=["Amina Alami"])
    email: EmailStr = Field(..., description="Adresse email unique", examples=["amina@example.com"])
    password: str = Field(..., min_length=6, max_length=100, description="Mot de passe (minimum 6 caractères)", examples=["Secret123!"])
    phone: Optional[str] = Field(None, max_length=30, description="Numéro de téléphone de contact", examples=["+212 600-000000"])


class UserLogin(BaseModel):
    """Données reçues lors de la connexion (POST /api/auth/login)."""
    email: EmailStr = Field(..., description="Adresse email", examples=["amina@example.com"])
    password: str = Field(..., description="Mot de passe", examples=["Secret123!"])


class UserResponse(BaseModel):
    """Informations publiques d'un utilisateur retournées par l'API."""
    id: int
    full_name: str
    email: str
    phone: Optional[str] = None
    avatar_url: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PublicUserResponse(BaseModel):
    """Profil minimal public pour la messagerie interne (sans email ni téléphone)."""
    id: int
    full_name: str
    avatar_url: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class UserUpdate(BaseModel):
    """Données modifiables du profil utilisateur connecté (PUT /api/auth/me)."""
    full_name: Optional[str] = Field(
        None,
        min_length=2,
        max_length=120,
        description="Nom complet de l'utilisateur"
    )
    phone: Optional[str] = Field(
        None,
        max_length=30,
        description="Numéro de téléphone de contact"
    )
    avatar_url: Optional[str] = Field(
        None,
        max_length=500,
        description="URL de la photo de profil"
    )


class TokenResponse(BaseModel):
    """Réponse après inscription ou connexion réussie avec token JWT."""
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
