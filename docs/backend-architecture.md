# Backend Architecture Specification
## FastAPI Engine & Modular Backend System

---

## 1. Executive Summary

The backend system is built on **FastAPI (Python 3.11+)** featuring an asynchronous non-blocking runtime, dependency injection, and Pydantic V2 data validation. It acts as the orchestration gateway connecting the React Redux client with Supabase PostgreSQL (via SQLAlchemy 2.0 Async + Alembic) and the LangGraph AI Execution Engine (powered by Groq `llama-3.3-70b-versatile` & `gemma2-9b-it`).

---

## 2. Directory & Package Structure

```
backend/
├── alembic/                      # Alembic Database Migration Scripts
│   ├── env.py
│   └── versions/
├── app/
│   ├── main.py                   # FastAPI Application Entrypoint
│   ├── config.py                 # Pydantic BaseSettings Configuration
│   ├── api/
│   │   ├── v1/
│   │   │   ├── router.py         # Main V1 API Router
│   │   │   ├── auth.py           # OAuth2 JWT & E-Signature Verification
│   │   │   ├── complaints.py     # Complaint Ingestion & Triage Endpoints
│   │   │   ├── ai_triage.py      # LangGraph Agent Trigger Endpoints
│   │   │   ├── capa.py           # CAPA & Investigation Endpoints
│   │   │   ├── audit.py          # 21 CFR Part 11 Audit Logs Endpoints
│   │   │   └── analytics.py      # Regulatory Reporting & KPI Metrics
│   ├── core/
│   │   ├── security.py           # Password Hashing & Token Encoding
│   │   ├── middleware.py         # Audit Logging Interceptor Middleware
│   │   └── exceptions.py         # Global Exception Handlers
│   ├── db/
│   │   ├── session.py            # SQLAlchemy Async Engine & Session Local
│   │   └── supabase.py           # Supabase SDK Client Wrapper
│   ├── models/                   # SQLAlchemy ORM Data Models
│   │   ├── user.py
│   │   ├── complaint.py
│   │   ├── ai_analysis.py
│   │   ├── capa.py
│   │   └── audit.py
│   ├── schemas/                  # Pydantic Schemas (Input/Output DTOs)
│   │   ├── complaint_schema.py
│   │   ├── ai_schema.py
│   │   ├── capa_schema.py
│   │   └── audit_schema.py
│   ├── services/                 # Core Business Logic Layer
│   │   ├── complaint_service.py
│   │   ├── audit_service.py
│   │   └── notification_service.py
│   └── agents/                   # LangGraph AI Workflow Engine
│       ├── graph.py              # StateGraph Builder & Nodes
│       ├── prompts.py            # Pharma Domain Prompts
│       └── groq_client.py        # Groq Client Initialization (llama-3.3 & gemma2)
├── tests/                        # Pytest Test Suite
│   ├── test_complaints.py
│   ├── test_ai_agent.py
│   └── test_audit_logs.py
├── alembic.ini
└── requirements.txt
```

---

## 3. Core API Endpoint Specifications

### 3.1 Complaint Management (`/api/v1/complaints`)

| Method | Endpoint Path | Description | Access Scope |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/complaints` | Ingest new customer complaint & initiate async storage | `complaints:write` |
| `GET` | `/api/v1/complaints` | Filter & paginate complaint list (Severity, Status, Lot #) | `complaints:read` |
| `GET` | `/api/v1/complaints/{id}` | Get detailed complaint record with attachments & AI findings | `complaints:read` |
| `POST` | `/api/v1/complaints/{id}/triage` | Trigger LangGraph AI triage workflow | `triage:execute` |
| `POST` | `/api/v1/complaints/{id}/approve` | E-Sign approval of AI triage & severity rating | `triage:approve` |

### 3.2 CAPA & Investigation (`/api/v1/capa`)

| Method | Endpoint Path | Description | Access Scope |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/capa/investigation` | Log 5-Why RCA findings for a complaint | `capa:write` |
| `POST` | `/api/v1/capa/actions` | Assign corrective or preventive action item | `capa:write` |
| `PUT` | `/api/v1/capa/actions/{id}/status` | Update status of CAPA action item | `capa:execute` |

### 3.3 Audit & Regulatory Compliance (`/api/v1/audit`)

| Method | Endpoint Path | Description | Access Scope |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/audit/trail` | Retrieve immutable audit log entries with filters | `audit:read` |
| `POST` | `/api/v1/audit/export` | Export full complaint package PDF/ZIP with cryptographic hash | `audit:export` |

---

## 4. Key Middleware Architecture

### 4.1 21 CFR Part 11 Audit Trail Interceptor

FastAPI custom middleware intercepts all mutating HTTP calls (`POST`, `PUT`, `PATCH`, `DELETE`) and automatically writes an immutable log record to PostgreSQL before committing the HTTP response.

```python
# Conceptual Middleware Pattern
import time
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware

class AuditTrailMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        start_time = time.time()
        
        # Read request context
        user = getattr(request.state, "user", None)
        user_id = user.id if user else None
        ip_address = request.client.host
        
        response = await call_next(request)
        
        # Intercept mutating requests
        if request.method in ["POST", "PUT", "PATCH", "DELETE"]:
            reason = request.headers.get("X-Audit-Reason", "Standard system operation")
            esign_hash = request.headers.get("X-ESign-Signature-Hash", None)
            
            # Write to audit_logs via async task
            await write_audit_log_record(
                user_id=user_id,
                method=request.method,
                path=request.url.path,
                status_code=response.status_code,
                ip_address=ip_address,
                change_reason=reason,
                esign_hash=esign_hash
            )
            
        return response
```

---

## 5. Groq & LangGraph Integration Service

The backend utilizes Groq's Python SDK configured with environment API keys:

```python
import os
from groq import AsyncGroq

groq_client = AsyncGroq(api_key=os.environ.get("GROQ_API_KEY"))

# Fast Model for Entity Extraction & Categorization
FAST_MODEL = "gemma2-9b-it"

# Deep Context Model for Root Cause Analysis & CAPA Generation
PRIMARY_MODEL = "llama-3.3-70b-versatile"
```

The `app/agents/graph.py` imports this client to execute LangGraph state nodes, passing JSON schemas for structured extraction.

---

## 6. Alembic & Database Session Management

All database interactions use SQLAlchemy 2.0 `AsyncSession`:

```python
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from app.config import settings

engine = create_async_engine(settings.DATABASE_URL, echo=False, future=True)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def get_db_session():
    async with AsyncSessionLocal() as session:
        yield session
```
