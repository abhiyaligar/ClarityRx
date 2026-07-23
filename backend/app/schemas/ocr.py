import uuid
from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class OcrDocumentResponse(BaseModel):
    id: uuid.UUID
    complaint_id: uuid.UUID
    file_name: str
    mime_type: str
    raw_extracted_text: str
    ocr_confidence: Optional[float] = None
    processed_at: datetime

    model_config = {"from_attributes": True}


class OcrProcessResponse(BaseModel):
    document: OcrDocumentResponse
    extracted_text: str
    word_count: int
