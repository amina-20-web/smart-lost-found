"""
Contrôleur REST (Router) pour les opérations CRUD sur les objets (Items).
Préfixe : /api/items
"""

import os
import re
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, status, BackgroundTasks
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.config import settings
from app.database import get_db
from app.events.publisher import publish_item_created
from app.models.item import ItemType, ItemStatus
from app.schemas.item import (
    ItemCreate,
    ItemUpdate,
    ItemStatusUpdate,
    ItemResponse
)
from app.services.item_service import ItemService

router = APIRouter(
    prefix="/api/items",
    tags=["Objets (Lost & Found)"]
)

ALLOWED_IMAGE_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}
SAFE_FILENAME_RE = re.compile(r"^[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif)$")


def _is_valid_image_bytes(data: bytes) -> bool:
    """Vérifie les signatures magiques des formats image supportés (JPEG, PNG, GIF, WEBP)."""
    if len(data) < 12:
        return False
    if data.startswith(b"\xff\xd8\xff"):
        return True
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return True
    if data.startswith((b"GIF87a", b"GIF89a")):
        return True
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return True
    return False


async def _save_uploaded_image(file: UploadFile) -> str:
    """Valide et sauvegarde une image sur disque, puis retourne son URL publique relative."""
    content_type = (file.content_type or "").lower()
    ext = ALLOWED_IMAGE_EXTENSIONS.get(content_type)
    if not ext and file.filename:
        _, raw_ext = os.path.splitext(file.filename.lower())
        if raw_ext in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
            ext = ".jpg" if raw_ext == ".jpeg" else raw_ext

    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Format d'image non supporté. Formats acceptés : JPG, PNG, WEBP, GIF."
        )

    data = await file.read()
    if not data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le fichier image est vide."
        )
    if len(data) > settings.MAX_IMAGE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="L'image dépasse la taille maximale autorisée (5 Mo)."
        )
    if not _is_valid_image_bytes(data):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Le contenu du fichier ne correspond pas à une image valide."
        )

    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(settings.UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(data)

    return f"/api/items/uploads/{filename}"


@router.post(
    "/upload",
    status_code=status.HTTP_201_CREATED,
    summary="Téléverser une photo d'objet"
)
async def upload_item_image(file: UploadFile = File(...)):
    """Valide et stocke une image sur le disque persistant, et retourne son URL."""
    image_url = await _save_uploaded_image(file)
    return {"image_url": image_url}


@router.get(
    "/uploads/{filename}",
    summary="Récupérer une photo d'objet téléversée"
)
def get_uploaded_image(filename: str):
    """Sert un fichier image stocké dans le dossier persistant des uploads."""
    if not SAFE_FILENAME_RE.match(filename):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Nom de fichier invalide.")
    filepath = os.path.join(settings.UPLOAD_DIR, filename)
    if not os.path.isfile(filepath):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image introuvable.")
    return FileResponse(filepath)


@router.post(
    "",
    response_model=ItemResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Déclarer un nouvel objet perdu ou trouvé"
)
def create_item(
    item_in: ItemCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Crée une déclaration d'objet perdu (LOST) ou trouvé (FOUND).
    Le statut initial est automatiquement positionné à PENDING.
    Déclenche en tâche de fond la publication de l'événement ItemCreated vers RabbitMQ.
    """
    new_item = ItemService.create_item(db=db, item_in=item_in)
    
    # Envoi asynchrone de l'événement pour ne pas ralentir la réponse HTTP
    background_tasks.add_task(publish_item_created, new_item)
    
    return new_item


@router.get(
    "",
    response_model=List[ItemResponse],
    summary="Récupérer la liste des objets déclarés"
)
def get_items(
    type: Optional[ItemType] = Query(None, description="Filtrer par type (LOST ou FOUND)"),
    status: Optional[ItemStatus] = Query(None, description="Filtrer par statut (PENDING, MATCHED, CLAIMED, ARCHIVED)"),
    user_id: Optional[int] = Query(None, description="Filtrer les objets déclarés par un utilisateur spécifique"),
    skip: int = Query(0, ge=0, description="Nombre d'éléments à sauter (pagination)"),
    limit: int = Query(100, ge=1, le=100, description="Nombre maximum d'éléments à retourner"),
    db: Session = Depends(get_db)
):
    """
    Renvoie tous les objets enregistrés, avec possibilité de filtrer par type, statut et utilisateur.
    """
    return ItemService.get_items(
        db=db,
        skip=skip,
        limit=limit,
        item_type=type,
        status=status,
        user_id=user_id
    )


@router.get(
    "/{id}",
    response_model=ItemResponse,
    summary="Consulter les détails d'un objet spécifique"
)
def get_item(
    id: int,
    db: Session = Depends(get_db)
):
    """
    Retourne les informations détaillées d'un objet par son ID.
    Renvoie une erreur 404 si l'objet n'existe pas.
    """
    item = ItemService.get_item_by_id(db=db, item_id=id)
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"L'objet avec l'identifiant {id} n'a pas été trouvé."
        )
    return item


@router.put(
    "/{id}",
    response_model=ItemResponse,
    summary="Modifier les informations d'un objet"
)
def update_item(
    id: int,
    item_in: ItemUpdate,
    db: Session = Depends(get_db)
):
    """
    Modifie les informations d'un objet existant.
    Renvoie une erreur 404 si l'objet n'existe pas.
    """
    updated_item = ItemService.update_item(db=db, item_id=id, item_in=item_in)
    if not updated_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Impossible de modifier : l'objet avec l'identifiant {id} n'existe pas."
        )
    return updated_item


@router.patch(
    "/{id}/status",
    response_model=ItemResponse,
    summary="Modifier le statut d'un objet"
)
def update_item_status(
    id: int,
    status_in: ItemStatusUpdate,
    db: Session = Depends(get_db)
):
    """
    Permet de faire évoluer le cycle de vie d'un objet (ex: de PENDING vers MATCHED ou CLAIMED).
    """
    updated_item = ItemService.update_item_status(db=db, item_id=id, status_in=status_in)
    if not updated_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Impossible de changer le statut : l'objet avec l'identifiant {id} n'existe pas."
        )
    return updated_item


@router.delete(
    "/{id}",
    status_code=status.HTTP_200_OK,
    summary="Supprimer une déclaration d'objet"
)
def delete_item(
    id: int,
    db: Session = Depends(get_db)
):
    """
    Supprime définitivement une déclaration de la base de données.
    """
    success = ItemService.delete_item(db=db, item_id=id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Impossible de supprimer : l'objet avec l'identifiant {id} n'existe pas."
        )
    return {"message": f"L'objet avec l'identifiant {id} a été supprimé avec succès."}
