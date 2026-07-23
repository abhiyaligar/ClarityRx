# Backend Architecture Specification
## FastAPI Engine, OCR Service & Conversational Copilot Edit API

---

## 1. Executive Summary

The **FastAPI** backend service supports the **ClarityRx** workflow, providing asynchronous endpoints for user authentication, OCR document extraction, conversational field patching via LangGraph, and full QMS ledger commitment with 21 CFR Part 11 audit trails.

> **Current status:** Auth ✅, Complaint CRUD ✅, OCR ✅, LangGraph Agent Engine ✅. QMS ledger commit is planned.

---

## 1.1 Current Backend Structure

```
backend/
├── alembic/
│   ├── env.py                          # Async Alembic environment
│   ├── script.py.mako                  # Migration template
│   └── versions/
│       ├── 0001_create_users_table.py          # Users table
│       ├── ea21c5614c13_create_complaints_table.py  # Complaints table
│       └── 81166ec4f443_create_ocr_documents_table.py  # OCR documents table
├── app/
│   ├── __init__.py
│   ├── main.py                         # FastAPI entrypoint, CORS, routers
│   ├── config.py                       # Pydantic BaseSettings (.env loader)
│   ├── api/
│   │   └── v1/
│   │       ├── __init__.py
│   │       ├── auth.py                 # Auth routes (signup, login, me)
│   │       ├── complaints.py           # Complaint CRUD routes
│   │       ├── ocr.py                  # OCR document upload endpoint
│   │       └── agent.py                # LangGraph Copilot process endpoint
│   ├── agents/
│   │   ├── __init__.py
│   │   ├── state.py                    # ComplaintAgentState TypedDict
│   │   ├── nodes.py                    # LangGraph nodes (extract, edit, risk)
│   │   └── graph.py                    # Compiled StateGraph definition
│   ├── core/
│   │   ├── __init__.py
│   │   ├── security.py                 # JWT + bcrypt utilities
│   │   └── hash.py                     # SHA-256 uniqueness hash for dedup
│   ├── db/
│   │   ├── __init__.py
│   │   ├── base.py                     # SQLAlchemy DeclarativeBase
│   │   └── session.py                  # Async engine + session factory
│   ├── models/
│   │   ├── __init__.py                 # Imports all models for Alembic
│   │   ├── user.py                     # User ORM model
│   │   ├── complaint.py                # Complaint ORM model
│   │   └── ocr_document.py             # OcrDocument ORM model
│   ├── schemas/
│   │   ├── __init__.py
│   │   ├── auth.py                     # Pydantic v2 auth schemas
│   │   ├── complaint.py                # Complaint Pydantic schemas
│   │   └── ocr.py                      # OCR Pydantic schemas
│   └── services/
│       ├── __init__.py
│       └── ocr_service.py              # Simple OCR (pdfplumber/pytesseract)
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
- Password hashing via `bcrypt` directly (see `app/core/security.py`)
- JWT access tokens with configurable expiry via `PyJWT` (default 60 min)
- Bearer token extraction via `HTTPBearer` FastAPI dependency
- Async DB lookups via SQLAlchemy 2.0 async sessions

### 2.2 Complaint CRUD (`/api/v1/complaints`) — ✅ Implemented

| Method | Endpoint Path | Description | Auth Required |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/complaints` | Create a new complaint draft (auto-generates complaint_number); returns 409 if duplicate hash exists | Bearer Token |
| `GET` | `/api/v1/complaints` | List complaints with pagination & status filter | Bearer Token |
| `GET` | `/api/v1/complaints/{id}` | Get a single complaint by ID | Bearer Token |
| `PATCH` | `/api/v1/complaints/{id}` | Update complaint fields; recomputes uniqueness hash & returns 409 on collision | Bearer Token |
| `DELETE` | `/api/v1/complaints/{id}` | Delete a complaint | Bearer Token |

**Uniqueness Dedup (v1):** POST and PATCH compute a SHA-256 hash from (first-4 customer_name, first-2 complaint_source, first-5 product_name, batch_number, affected_quantity, manufacturing_date, expiry_date). If a collision is found (excluding self on PATCH), a 409 Conflict is returned. The hash is also recomputed inside `POST /api/v1/copilot/process` after entity extraction or edit delta is applied.

### 2.3 OCR & Document Ingestion (`/api/v1/ocr`) — ✅ Implemented

| Method | Endpoint Path | Description | Payload / Query |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/ocr/process` | Upload PDF/Image, extract text via pdfplumber/pytesseract, store in ocr_documents | `multipart/form-data` (file) + `complaint_id` query param |

### 2.4 Conversational Copilot (`/api/v1/copilot`) — ✅ Implemented

| Method | Endpoint Path | Description | Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/copilot/process` | LangGraph: extract entities from raw text, process edit prompts, run risk assessment & update complaint in DB | `{ complaint_id, raw_text?, user_prompt?, current_form_state }` |

**Implementation details:**
- LangGraph `StateGraph` with 3 nodes: `extract_entities_node`, `copilot_edit_node`, `risk_assessment_node`
- Conditional entry: if `raw_text` is empty and `user_prompt` is present, skip extraction and apply edit directly
- Groq `llama-3.1-8b-instant` for extraction & edit (fast), `llama-3.3-70b-versatile` for risk assessment (deep)
- On completion, writes severity, suggested_next_action, initial_risk_assessment back to `complaints` table

### 2.5 QMS Ledger Commit — 🔜 Planned

| Method | Endpoint Path | Description | Access Scope |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/complaints/{id}/commit` | Commit complaint to QMS Ledger with E-Signature | Bearer Token + E-Sign body |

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

## 4. LangGraph Agent Engine (`app/agents/`)

The conversational copilot is now powered by a LangGraph `StateGraph` (see [ai-agent-architecture.md](ai-agent-architecture.md)). The old `edit_handler.py` has been replaced by the graph-based implementation in `app/agents/graph.py`, `app/agents/state.py`, and `app/agents/nodes.py`.

**Key improvements:**
- LangGraph `StateGraph` with conditional routing: raw text → extraction, edit prompt → edit node
- All nodes use `llama-3.1-8b-instant` (previously `gemma2-9b-it`) for extraction/editing
- Risk assessment uses `llama-3.3-70b-versatile` for deep reasoning
- Full pipeline exposed at `POST /api/v1/copilot/process`
