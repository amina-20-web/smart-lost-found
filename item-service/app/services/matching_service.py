"""
Service de calcul de similarité et détection de correspondances (Matching Engine).
Compare un objet nouvellement déclaré avec les objets déclarés précédemment du type opposé.
"""

import logging
from typing import Optional
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.item import Item, ItemType, ItemStatus
from app.events.publisher import publish_match_found

logger = logging.getLogger(__name__)


def calculate_similarity(item_a: Item, item_b: Item) -> float:
    """
    Calcule un score de similarité entre deux objets (0 à 100%).
    - Même catégorie : +40%
    - Même couleur : +25%
    - Même lieu ou lieu proche : jusqu'à +20%
    - Mots-clés en commun dans titre / description : jusqu'à +15%
    """
    score = 0.0

    # 1. Catégorie (40 pts)
    cat_a = (item_a.category or "").strip().upper()
    cat_b = (item_b.category or "").strip().upper()
    if cat_a and cat_b and cat_a == cat_b:
        score += 40.0

    # 2. Couleur (25 pts)
    col_a = (item_a.color or "").strip().upper()
    col_b = (item_b.color or "").strip().upper()
    if col_a and col_b and col_a == col_b:
        score += 25.0

    # 3. Lieu (20 pts)
    loc_a = (item_a.location or "").strip().lower()
    loc_b = (item_b.location or "").strip().lower()
    if loc_a and loc_b:
        if loc_a == loc_b:
            score += 20.0
        elif loc_a in loc_b or loc_b in loc_a:
            score += 15.0

    # 4. Mots-clés dans Titre & Description (15 pts)
    text_a = f"{item_a.title or ''} {item_a.description or ''}".lower()
    text_b = f"{item_b.title or ''} {item_b.description or ''}".lower()

    words_a = {w for w in text_a.replace(',', ' ').replace('.', ' ').split() if len(w) > 3}
    words_b = {w for w in text_b.replace(',', ' ').replace('.', ' ').split() if len(w) > 3}

    common_words = words_a.intersection(words_b)
    if common_words:
        score += min(15.0, len(common_words) * 7.5)

    return min(100.0, score)


def process_matching_for_item_id(item_id: int, min_threshold: float = 60.0):
    """
    Fonction exécutée en tâche de fond pour analyser les correspondances potentielles.
    Ouvre une session SQLAlchemy dédiée pour garantir l'isolation et la thread-safety.
    """
    db: Session = SessionLocal()
    try:
        new_item = db.query(Item).filter(Item.id == item_id).first()
        if not new_item or new_item.status != ItemStatus.PENDING:
            return

        opposite_type = ItemType.FOUND if new_item.type == ItemType.LOST else ItemType.LOST
        candidates = (
            db.query(Item)
            .filter(Item.type == opposite_type, Item.status == ItemStatus.PENDING)
            .all()
        )

        for candidate in candidates:
            score = calculate_similarity(new_item, candidate)
            if score >= min_threshold:
                logger.info(
                    f"[Matching] Correspondance trouvée ! #{new_item.id} ({new_item.type.value}) "
                    f"<-> #{candidate.id} ({candidate.type.value}) avec un score de {score:.1f}%"
                )

                # Mise à jour des statuts
                new_item.status = ItemStatus.MATCHED
                candidate.status = ItemStatus.MATCHED
                db.commit()

                lost_item = new_item if new_item.type == ItemType.LOST else candidate
                found_item = candidate if new_item.type == ItemType.LOST else new_item

                # Publication vers RabbitMQ pour notification-service
                publish_match_found(
                    user_id=lost_item.user_id,
                    lost_item_id=lost_item.id,
                    found_item_id=found_item.id,
                    score=score,
                    item_title=lost_item.title,
                    location=lost_item.location or ""
                )
                break

    except Exception as e:
        logger.error(f"[Matching] Erreur lors du calcul de correspondance pour l'objet #{item_id}: {e}")
        db.rollback()
    finally:
        db.close()
