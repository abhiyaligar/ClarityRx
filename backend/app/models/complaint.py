import uuid
from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, String, Text, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.user import User


class Complaint(Base):
    __tablename__ = "complaints"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        index=True,
    )
    complaint_number: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False, index=True
    )
    complaint_source: Mapped[str | None] = mapped_column(String(100), nullable=True)
    customer_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    product_name: Mapped[str] = mapped_column(String(255), nullable=False)
    product_strength: Mapped[str | None] = mapped_column(String(100), nullable=True)
    batch_number: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    affected_quantity: Mapped[str | None] = mapped_column(String(100), nullable=True)
    manufacturing_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    originating_site_block: Mapped[str | None] = mapped_column(
        String(150), nullable=True
    )
    impacted_npm: Mapped[str | None] = mapped_column(String(255), nullable=True)
    complaint_category: Mapped[str | None] = mapped_column(String(150), nullable=True)
    complaint_description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[str | None] = mapped_column(String(20), nullable=True)
    suggested_next_action: Mapped[str | None] = mapped_column(Text, nullable=True)
    initial_risk_assessment: Mapped[str | None] = mapped_column(Text, nullable=True)
    uniqueness_hash: Mapped[str | None] = mapped_column(
        String(64), unique=True, nullable=True, index=True
    )
    status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="PENDING_TRIAGE", index=True
    )
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    owner: Mapped[User] = relationship(lazy="selectin")

    def __repr__(self) -> str:
        return f"<Complaint id={self.id} number={self.complaint_number}>"
