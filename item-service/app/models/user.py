"""
Modèle SQLAlchemy représentant la table 'users' dans MySQL.
"""

from sqlalchemy import Column, Integer, String, DateTime, func

from app.database import Base


class User(Base):
    """
    Table 'users' stockant les comptes utilisateurs inscrits.
    """
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(120), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    phone = Column(String(30), nullable=True)
    avatar_url = Column(String(500), nullable=True)

    created_at = Column(DateTime, nullable=False, server_default=func.now())
    updated_at = Column(
        DateTime,
        nullable=False,
        server_default=func.now(),
        onupdate=func.now()
    )

    def __repr__(self):
        return f"<User id={self.id} email='{self.email}' full_name='{self.full_name}'>"
