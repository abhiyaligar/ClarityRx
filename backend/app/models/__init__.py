# Import all models here so Alembic autogenerate picks them up
from app.models.user import User  # noqa: F401
from app.models.complaint import Complaint  # noqa: F401
from app.models.ocr_document import OcrDocument  # noqa: F401

__all__ = ["User", "Complaint", "OcrDocument"]
