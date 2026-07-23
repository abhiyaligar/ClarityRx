import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.auth import get_current_user
from app.db.session import get_db
from app.models.complaint import Complaint
from app.models.ocr_document import OcrDocument
from app.models.user import User
from app.schemas.ocr import OcrDocumentResponse, OcrProcessResponse
from app.services.ocr_service import extract_text_from_file

router = APIRouter(prefix="/ocr", tags=["OCR"])

MAX_FILE_SIZE = 10 * 1024 * 1024
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/tiff",
    "image/bmp",
}


@router.post("/process", response_model=OcrProcessResponse)
async def process_ocr(
    complaint_id: uuid.UUID,
    file: UploadFile = File(...),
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

    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename is required.",
        )

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    mime_type = file.content_type or f"application/{ext}"

    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Max 10MB allowed.",
        )

    extracted_text = extract_text_from_file(contents, file.filename)

    doc = OcrDocument(
        complaint_id=complaint_id,
        file_name=file.filename,
        mime_type=mime_type,
        raw_extracted_text=extracted_text,
    )
    db.add(doc)
    await db.commit()
    await db.refresh(doc)

    return OcrProcessResponse(
        document=OcrDocumentResponse.model_validate(doc),
        extracted_text=extracted_text,
        word_count=len(extracted_text.split()),
    )
