"""
Module des routeurs FastAPI pour les différents endpoints.
"""

from app.routers.items import router as items_router
from app.routers.auth import router as auth_router

__all__ = ["items_router", "auth_router"]
