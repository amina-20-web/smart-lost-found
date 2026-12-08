"""
Routeur FastAPI pour l'authentification et la gestion des utilisateurs.
Endpoints :
- POST /api/auth/register   : Inscription d'un nouvel utilisateur
- POST /api/auth/login      : Connexion et génération du token JWT
- GET  /api/auth/me         : Profil de l'utilisateur connecté
- PUT  /api/auth/me         : Mise à jour du profil connecté
- POST /api/auth/me/avatar  : Téléversement de la photo de profil
- GET  /api/auth/users      : Liste des utilisateurs inscrits (démo)
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Header, UploadFile, File
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.items import _save_uploaded_image
from app.schemas.user import UserRegister, UserLogin, UserResponse, PublicUserResponse, UserUpdate, TokenResponse
from app.security import hash_password, verify_password, create_access_token, decode_access_token

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentification & Utilisateurs"]
)


def get_current_user(
    authorization: Optional[str] = Header(None),
    db: Session = Depends(get_db)
) -> User:
    """
    Dépendance FastAPI pour extraire et valider l'utilisateur connecté depuis le token JWT.
    """
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token d'authentification manquant ou invalide.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = authorization.split(" ")[1]
    payload = decode_access_token(token)
    if not payload or "sub" not in payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expirée ou token invalide.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = int(payload["sub"])
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable."
        )

    return user


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Créer un nouveau compte utilisateur"
)
def register(
    user_in: UserRegister,
    db: Session = Depends(get_db)
):
    """
    Inscrit un nouvel utilisateur :
    - Vérifie l'unicité de l'email
    - Hache le mot de passe de manière sécurisée avec bcrypt
    - Enregistre l'utilisateur dans MySQL
    - Renvoie l'utilisateur et un jeton JWT d'authentification
    """
    # Vérification si l'email existe déjà
    existing_user = db.query(User).filter(User.email == user_in.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cette adresse email est déjà associée à un compte."
        )

    # Création du nouvel utilisateur avec mot de passe haché
    db_user = User(
        full_name=user_in.full_name.strip(),
        email=user_in.email.lower().strip(),
        hashed_password=hash_password(user_in.password),
        phone=user_in.phone.strip() if user_in.phone else None
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # Génération du token JWT
    token = create_access_token(subject=db_user.id)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=db_user
    )


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Se connecter avec email et mot de passe"
)
def login(
    credentials: UserLogin,
    db: Session = Depends(get_db)
):
    """
    Authentifie un utilisateur :
    - Vérifie l'email et le hash du mot de passe
    - Renvoie un token JWT valide pour les futures requêtes
    """
    user = db.query(User).filter(User.email == credentials.email.lower().strip()).first()
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Adresse email ou mot de passe incorrect."
        )

    token = create_access_token(subject=user.id)

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        user=user
    )


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Obtenir les informations du profil connecté"
)
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    """
    Retourne les données de l'utilisateur actuellement authentifié par son token JWT.
    """
    return current_user


@router.put(
    "/me",
    response_model=UserResponse,
    summary="Mettre à jour les informations du profil connecté"
)
def update_my_profile(
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Met à jour le nom complet, le téléphone ou la photo de profil de l'utilisateur connecté.
    Seul l'utilisateur authentifié par son token JWT peut modifier son propre profil.
    """
    update_data = payload.model_dump(exclude_unset=True)

    if "full_name" in update_data:
        cleaned_name = (update_data["full_name"] or "").strip()
        if len(cleaned_name) < 2:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Le nom complet doit contenir au moins 2 caractères."
            )
        current_user.full_name = cleaned_name

    if "phone" in update_data:
        cleaned_phone = (update_data["phone"] or "").strip()
        current_user.phone = cleaned_phone or None

    if "avatar_url" in update_data:
        cleaned_avatar = (update_data["avatar_url"] or "").strip()
        current_user.avatar_url = cleaned_avatar or None

    db.commit()
    db.refresh(current_user)
    return current_user


@router.post(
    "/me/avatar",
    response_model=UserResponse,
    summary="Téléverser la photo de profil de l'utilisateur connecté"
)
async def upload_my_avatar(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Enregistre une photo de profil dans le stockage persistant et met à jour l'utilisateur connecté.
    """
    avatar_url = await _save_uploaded_image(file)
    current_user.avatar_url = avatar_url
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get(
    "/users",
    response_model=List[UserResponse],
    summary="Lister tous les utilisateurs (pour les tests et la démo)"
)
def list_users(
    db: Session = Depends(get_db)
):
    """
    Retourne la liste des utilisateurs enregistrés (sans les mots de passe).
    """
    return db.query(User).order_by(User.id.asc()).all()


@router.get(
    "/public/{user_id}",
    response_model=PublicUserResponse,
    summary="Obtenir le profil minimal public d'un utilisateur (nom et avatar)"
)
def get_public_user_profile(
    user_id: int,
    db: Session = Depends(get_db)
):
    """
    Retourne uniquement l'ID, le nom complet et l'avatar pour les échanges de messagerie.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable."
        )
    return user
