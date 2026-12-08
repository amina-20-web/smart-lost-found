"""
Module de configuration centralisée de l'application.
Utilise Pydantic Settings pour charger les variables d'environnement depuis le fichier .env.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "Smart Lost & Found - Item Service"
    APP_VERSION: str = "1.0.0"

    # Base de données (MySQL via XAMPP)
    DATABASE_URL: str = "mysql+pymysql://root:@localhost:3306/item_db"

    # Sécurité JWT (Authentification)
    JWT_SECRET_KEY: str = "smart-lost-found-secret-token-key-master-2026-secure"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 jours

    # Bus d'événements RabbitMQ (CloudAMQP)
    RABBITMQ_URL: str = ""
    RABBITMQ_EXCHANGE: str = "smartlostfound.exchange"
    RABBITMQ_ITEM_ROUTING_KEY: str = "item.created"

    # Stockage persistant des photos d'objets
    UPLOAD_DIR: str = "/app/uploads"
    MAX_IMAGE_SIZE_BYTES: int = 5 * 1024 * 1024  # 5 Mo

    # Charge automatiquement les variables depuis .env
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
