# Backend Architecture Specification
## FastAPI Engine, OCR Service & Conversational Copilot Edit API

---

## 1. Executive Summary

The **FastAPI** backend service supports the **AIVOA Copilot** workflow, providing asynchronous endpoints for user authentication, OCR document extraction, conversational field patching via LangGraph, and full QMS ledger commitment with 21 CFR Part 11 audit trails.

> **Current status:** Auth system (signup/login/JWT) is implemented. OCR, Copilot editing, and Complaint ledger endpoints are planned.

---

## 1.1 Current Backend Structure

```
backend/
├── alembic/
│   ├── env.py                          # Async Alembic environment
│   ├── script.py.mako                  # Migration template
│   └── versions/
│       └── 0001_create_users_table.py  # Users table migration
├── app/
│   ├── __init__.py
│   ├── main.py                         # FastAPI entrypoint, CORS, routers
│   ├── config.py                       # Pydantic BaseSettings (.env loader)
│   ├── api/
│   │   └── v1/
│   │       ├── __init__.py
│   │       └── auth.py                 # Auth routes (signup, login, me)
│   ├── core/
│   │   ├── __init__.py
│   │   └── security.py                 # JWT + bcrypt utilities
│   ├── db/
│   │   ├── __init__.py
│   │   ├── base.py                     # SQLAlchemy DeclarativeBase
│   │   └── session.py                  # Async engine + session factory
│   ├── models/
│   │   ├── __init__.py                 # Imports all models for Alembic
│   │   └── user.py                     # User ORM model
│   └── schemas/
│       ├── __init__.py
│       └── auth.py                     # Pydantic v2 auth schemas
├── alembic.ini
├── requirements.txt
└── .env
```

---

## 2. API Endpoint Specifications

### 2.1 Authentication (`/api/v1/auth`) — ✅ Implemented

| Method | Endpoint Path | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Register new user (full_name, email, password); returns JWT token | No |
| `POST` | `/api/v1/auth/login` | Authenticate user by email + password; returns JWT token | No |
| `GET` | `/api/v1/auth/me` | Get current authenticated user profile | Bearer Token |

**Implementation details:**
- Password hashing via `passlib[bcrypt]` (see `app/core/security.py`)
- JWT access tokens with configurable expiry via `PyJWT` (default 60 min)
- Bearer token extraction via `HTTPBearer` FastAPI dependency
- Async DB lookups via SQLAlchemy 2.0 async sessions

### 2.2 OCR & Document Ingestion (`/api/v1/ocr`) — 🔜 Planned

| Method | Endpoint Path | Description | Payload / Query |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/ocr/process` | Upload PDF/Image, run simple OCR extraction, and parse initial entities | `multipart/form-data` (file) |

### 2.3 Conversational Copilot Editing (`/api/v1/copilot`) — 🔜 Planned

| Method | Endpoint Path | Description | Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/copilot/edit` | Process user conversational edit prompt (e.g. *"Batch No is XYZ1234"*), patch state, and re-evaluate risk | `{ complaint_id, user_prompt, current_form_state }` |

### 2.4 Complaint & QMS Ledger (`/api/v1/complaints`) — 🔜 Planned

| Method | Endpoint Path | Description | Access Scope |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/complaints/draft` | Save/update in-progress complaint draft | `complaints:write` |
| `POST` | `/api/v1/complaints/commit` | Commit complaint to QMS Ledger with E-Signature | `complaints:commit` |

---

## 3. Simple OCR Service Implementation Details (`app/services/ocr_service.py`)

The OCR service provides a lightweight extraction pipeline for PDF and image complaint files:

```python
# app/services/ocr_service.py
import io
import pdfplumber
from PIL import Image
import pytesseract

class OCRService:
    @staticmethod
    async def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
        """
        Extracts plain text from PDF documents or image files.
        """
        if filename.endswith(".pdf"):
            text = ""
            with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                for page in pdf.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
            return text.strip()
        else:
            # Image OCR via PyTesseract
            image = Image.open(io.BytesIO(file_bytes))
            text = pytesseract.image_to_string(image)
            return text.strip()
```

---

## 4. Conversational Copilot Edit Handler (`app/agents/edit_handler.py`)

When the user sends a message like *"Sorry, the batch number is XYZ1234"*, this service invokes Groq `gemma2-9b-it` to extract the target field delta, merges it into the existing form state, and re-evaluates risk with `llama-3.3-70b-versatile`:

```python
# app/agents/edit_handler.py
from typing import Dict, Any
from groq import AsyncGroq
from app.config import settings

groq_client = AsyncGroq(api_key=settings.GROQ_API_KEY)

async def handle_copilot_edit(
    current_state: Dict[str, Any], 
    user_prompt: str
) -> Dict[str, Any]:
    """
    Parses conversational edit intent, updates targeted form fields,
    preserves all other existing fields, and re-evaluates risk.
    """
    # Step 1: Detect delta using gemma2-9b-it
    prompt = f"""
    Current Form State: {current_state}
    User Natural Language Edit Prompt: "{user_prompt}"
    
    Task: Identify which specific form field(s) the user wants to update and return ONLY a JSON dictionary of the updated keys and values.
    Do NOT include unchanged fields.
    """
    
    response = await groq_client.chat.completions.create(
        model="gemma2-9b-it",
        messages=[{"role": "user", "content": prompt}],
        response_format={"type": "json_object"}
    )
    
    delta = response.choices[0].message.content
    
    # Step 2: Merge delta into current_state (State Preservation)
    updated_state = current_state.copy()
    updated_state.update(delta)
    
    # Step 3: Re-evaluate risk using llama-3.3-70b-versatile if key fields changed
    if any(k in delta for k in ["batch_number", "defect_description", "product_name", "affected_quantity"]):
        risk_prompt = f"Re-evaluate initial risk assessment and severity rating for updated complaint details: {updated_state}"
        risk_response = await groq_client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[{"role": "user", "content": risk_prompt}],
            response_format={"type": "json_object"}
        )
        updated_state["risk_assessment"] = risk_response.choices[0].message.content

    return {
        "updated_form_state": updated_state,
        "copilot_reply": f"Form updated successfully based on your request. Modified fields: {list(delta.keys())}."
    }
```
