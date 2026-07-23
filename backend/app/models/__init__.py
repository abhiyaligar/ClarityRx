# Import all models here so Alembic autogenerate picks them up
from app.models.user import User  # noqa: F401

__all__ = ["User"]
