import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, field_validator


class ComplaintCreate(BaseModel):
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: str
    product_strength: Optional[str] = None
    batch_number: str
    affected_quantity: Optional[str] = None
    manufacturing_date: Optional[date] = None
    expiry_date: Optional[date] = None
    originating_site_block: Optional[str] = None
    impacted_npm: Optional[str] = None
    complaint_category: Optional[str] = None
    complaint_description: str

    @field_validator("product_name")
    @classmethod
    def product_name_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Product name cannot be empty.")
        return v.strip()

    @field_validator("batch_number")
    @classmethod
    def batch_number_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Batch number cannot be empty.")
        return v.strip()

    @field_validator("complaint_description")
    @classmethod
    def description_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Complaint description cannot be empty.")
        return v.strip()


class ComplaintUpdate(BaseModel):
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: Optional[str] = None
    product_strength: Optional[str] = None
    batch_number: Optional[str] = None
    affected_quantity: Optional[str] = None
    manufacturing_date: Optional[date] = None
    expiry_date: Optional[date] = None
    originating_site_block: Optional[str] = None
    impacted_npm: Optional[str] = None
    complaint_category: Optional[str] = None
    complaint_description: Optional[str] = None
    severity: Optional[str] = None
    suggested_next_action: Optional[str] = None
    initial_risk_assessment: Optional[str] = None
    status: Optional[str] = None


class ComplaintResponse(BaseModel):
    id: uuid.UUID
    complaint_number: str
    complaint_source: Optional[str] = None
    customer_name: Optional[str] = None
    product_name: str
    product_strength: Optional[str] = None
    batch_number: str
    affected_quantity: Optional[str] = None
    manufacturing_date: Optional[date] = None
    expiry_date: Optional[date] = None
    originating_site_block: Optional[str] = None
    impacted_npm: Optional[str] = None
    complaint_category: Optional[str] = None
    complaint_description: str
    severity: Optional[str] = None
    suggested_next_action: Optional[str] = None
    initial_risk_assessment: Optional[str] = None
    status: str
    uniqueness_hash: Optional[str] = None
    created_by: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class ComplaintListResponse(BaseModel):
    items: list[ComplaintResponse]
    total: int
    page: int
    page_size: int
