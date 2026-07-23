import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.auth import get_current_user
from app.core.hash import compute_uniqueness_hash
from app.db.session import get_db
from app.models.complaint import Complaint
from app.models.user import User
from app.schemas.complaint import (
    ComplaintCreate,
    ComplaintListResponse,
    ComplaintResponse,
    ComplaintUpdate,
)

router = APIRouter(prefix="/complaints", tags=["Complaints"])

VALID_STATUSES = {"PENDING_TRIAGE", "READY_TO_COMMIT", "COMMITTED"}
VALID_SEVERITIES = {"CRITICAL", "MAJOR", "MINOR"}


async def generate_complaint_number(db: AsyncSession) -> str:
    result = await db.execute(
        select(func.count()).select_from(Complaint)
    )
    count = result.scalar() or 0
    return f"CMP-{count + 1:06d}"


PLACEHOLDER_VALUES = {"pending", ""}


def _is_placeholder(val: str | None) -> bool:
    return val is None or val.strip().lower() in PLACEHOLDER_VALUES


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
async def create_complaint(
    payload: ComplaintCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    has_real_data = not (
        _is_placeholder(payload.product_name) or _is_placeholder(payload.batch_number)
    )

    uniqueness_hash = None
    if has_real_data:
        uniqueness_hash = compute_uniqueness_hash(
            customer_name=payload.customer_name,
            complaint_source=payload.complaint_source,
            product_name=payload.product_name,
            batch_number=payload.batch_number,
            affected_quantity=payload.affected_quantity,
            manufacturing_date=payload.manufacturing_date,
            expiry_date=payload.expiry_date,
        )
        existing = await db.execute(
            select(Complaint).where(Complaint.uniqueness_hash == uniqueness_hash)
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A complaint with matching fields already exists.",
            )

    complaint_number = await generate_complaint_number(db)
    complaint = Complaint(
        complaint_number=complaint_number,
        complaint_source=payload.complaint_source,
        customer_name=payload.customer_name,
        product_name=payload.product_name,
        product_strength=payload.product_strength,
        batch_number=payload.batch_number,
        affected_quantity=payload.affected_quantity,
        manufacturing_date=payload.manufacturing_date,
        expiry_date=payload.expiry_date,
        originating_site_block=payload.originating_site_block,
        impacted_npm=payload.impacted_npm,
        complaint_category=payload.complaint_category,
        complaint_description=payload.complaint_description,
        uniqueness_hash=uniqueness_hash,
        created_by=current_user.id,
    )
    db.add(complaint)
    await db.commit()
    await db.refresh(complaint)
    return ComplaintResponse.model_validate(complaint)


@router.get("", response_model=ComplaintListResponse)
async def list_complaints(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    search: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = select(Complaint).order_by(Complaint.created_at.desc())

    if status_filter:
        if status_filter not in VALID_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status. Must be one of: {', '.join(sorted(VALID_STATUSES))}",
            )
        query = query.where(Complaint.status == status_filter)

    if search:
        pattern = f"%{search}%"
        query = query.where(
            Complaint.complaint_number.ilike(pattern)
            | Complaint.product_name.ilike(pattern)
            | Complaint.batch_number.ilike(pattern)
            | Complaint.customer_name.ilike(pattern)
        )

    total_query = select(func.count()).select_from(Complaint)
    if status_filter:
        total_query = total_query.where(Complaint.status == status_filter)
    if search:
        pattern = f"%{search}%"
        total_query = total_query.where(
            Complaint.complaint_number.ilike(pattern)
            | Complaint.product_name.ilike(pattern)
            | Complaint.batch_number.ilike(pattern)
            | Complaint.customer_name.ilike(pattern)
        )
    total_result = await db.execute(total_query)
    total = total_result.scalar() or 0

    offset = (page - 1) * page_size
    query = query.offset(offset).limit(page_size)
    result = await db.execute(query)
    complaints = result.scalars().all()

    return ComplaintListResponse(
        items=[ComplaintResponse.model_validate(c) for c in complaints],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/{complaint_id}", response_model=ComplaintResponse)
async def get_complaint(
    complaint_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Complaint).where(Complaint.id == complaint_id)
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found.",
        )
    return ComplaintResponse.model_validate(complaint)


@router.patch("/{complaint_id}", response_model=ComplaintResponse)
async def update_complaint(
    complaint_id: uuid.UUID,
    payload: ComplaintUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Complaint).where(Complaint.id == complaint_id)
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found.",
        )

    update_data = payload.model_dump(exclude_unset=True)

    HASH_FIELDS = {"customer_name", "complaint_source", "product_name", "batch_number", "affected_quantity", "manufacturing_date", "expiry_date"}
    if HASH_FIELDS & update_data.keys():
        final_product = update_data.get("product_name", complaint.product_name)
        final_batch = update_data.get("batch_number", complaint.batch_number)
        has_real_data = not (
            _is_placeholder(final_product) or _is_placeholder(final_batch)
        )
        if has_real_data:
            new_hash = compute_uniqueness_hash(
                customer_name=update_data.get("customer_name", complaint.customer_name),
                complaint_source=update_data.get("complaint_source", complaint.complaint_source),
                product_name=final_product,
                batch_number=final_batch,
                affected_quantity=update_data.get("affected_quantity", complaint.affected_quantity),
                manufacturing_date=update_data.get("manufacturing_date", complaint.manufacturing_date),
                expiry_date=update_data.get("expiry_date", complaint.expiry_date),
            )
            dup = await db.execute(
                select(Complaint).where(
                    Complaint.uniqueness_hash == new_hash,
                    Complaint.id != complaint_id,
                )
            )
            if dup.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="A complaint with matching fields already exists.",
                )
            update_data["uniqueness_hash"] = new_hash
        else:
            update_data["uniqueness_hash"] = None

    if "status" in update_data and update_data["status"] is not None:
        if update_data["status"] not in VALID_STATUSES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status. Must be one of: {', '.join(sorted(VALID_STATUSES))}",
            )

    if "severity" in update_data and update_data["severity"] is not None:
        if update_data["severity"] not in VALID_SEVERITIES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid severity. Must be one of: {', '.join(sorted(VALID_SEVERITIES))}",
            )

    for field, value in update_data.items():
        setattr(complaint, field, value)

    await db.commit()
    await db.refresh(complaint)
    return ComplaintResponse.model_validate(complaint)


@router.delete("/{complaint_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_complaint(
    complaint_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Complaint).where(Complaint.id == complaint_id)
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found.",
        )
    await db.delete(complaint)
    await db.commit()
