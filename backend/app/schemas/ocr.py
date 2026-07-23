from pydantic import BaseModel


class OcrProcessResponse(BaseModel):
    extracted_text: str
    word_count: int
