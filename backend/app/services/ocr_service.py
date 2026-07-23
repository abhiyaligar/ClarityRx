import io

import pdfplumber
from PIL import Image


def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    if filename.lower().endswith(".pdf"):
        text = ""
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text.strip()

    try:
        image = Image.open(io.BytesIO(file_bytes))
        import pytesseract
        text = pytesseract.image_to_string(image)
        return text.strip()
    except Exception:
        return ""
