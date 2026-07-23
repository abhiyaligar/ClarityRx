# System Architecture Specification
## AI-Powered Customer Complaint Management System

---

## 1. Overview

The **Pharma AI Complaint Management System** is built on a resilient, micro-service friendly, layered architecture designed for speed, security, regulatory compliance, and seamless AI agent execution.

### Tech Stack Breakdown
- **Frontend Layer**: React SPA powered by Redux Toolkit for state management, styled with Google Inter typography and a pharma-grade UI design system.
- **Backend API Layer**: FastAPI (Python 3.11+) delivering asynchronous endpoints, dependency injection, and automatic OpenAPI schema generation.
- **Database & Migration Layer**: Supabase hosted PostgreSQL with Row Level Security (RLS) managed via Alembic for database version control and migration safety.
- **AI Agent Framework**: LangGraph state graph workflow engine.
- **Inference Engine & LLM**: Groq Cloud API leveraging `gemma2-9b-it` (lightweight fast triage & entity extraction) and `llama-3.3-70b-versatile` (deep context reasoning, root cause analysis, and historical complaint correlation).

---

## 2. End-to-End System Topology

```mermaid
graph TD
    subgraph Client Layer [Frontend - React + Redux Toolkit]
        UI[User Interface - Google Inter Typography]
        RS[Redux Store - State Slices: auth, complaints, triage, capa]
        API_CLIENT[Axios / RTK Query Client]
        UI --> RS
        RS --> API_CLIENT
    end

    subgraph Backend Gateway [FastAPI Backend Service]
        FASTAPI[FastAPI Gateway Router]
        AUTH[JWT Authentication & RBAC Guard]
        AUDIT_MW[21 CFR Part 11 Audit Trail Middleware]
        COMPLAINT_SVC[Complaint & CAPA Service]
        AGENT_RUNNER[LangGraph Execution Service]

        API_CLIENT -->|HTTPS / REST API| FASTAPI
        FASTAPI --> AUTH
        AUTH --> AUDIT_MW
        AUDIT_MW --> COMPLAINT_SVC
        AUDIT_MW --> AGENT_RUNNER
    end

    subgraph AI Engine [LangGraph & Groq LLM Cloud]
        LG_WORKFLOW[LangGraph StateGraph Engine]
        GROQ_FAST[Groq API: gemma2-9b-it\n(Fast Entity Extraction & Triage)]
        GROQ_DEEP[Groq API: llama-3.3-70b-versatile\n(Deep Reasoning, RCA & CAPA Synthesis)]

        AGENT_RUNNER --> LG_WORKFLOW
        LG_WORKFLOW -->|Structured Prompts| GROQ_FAST
        LG_WORKFLOW -->|Contextual Reasoning| GROQ_DEEP
    end

    subgraph Persistence Layer [Supabase PostgreSQL & Storage]
        SUPABASE_DB[(Supabase PostgreSQL Database)]
        SUPABASE_STORAGE[(Supabase Object Storage - Attachments/Lab Reports)]
        ALEMBIC[Alembic Migration Engine]

        COMPLAINT_SVC -->|SQLAlchemy Async / PG Drivers| SUPABASE_DB
        COMPLAINT_SVC -->|S3 Protocol| SUPABASE_STORAGE
        ALEMBIC -->|DDL Migrations| SUPABASE_DB
    end

    subgraph Compliance & Audit [Immutable Ledger Logs]
        AUDIT_TBL[(audit_logs Table - Append Only)]
        AUDIT_MW -->|Sync Write| AUDIT_TBL
    end
```

---

## 3. Data Flow & Processing Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor QA as QA Lead / Intake User
    participant FE as React + Redux Frontend
    participant BE as FastAPI Backend
    participant AUD as Audit Middleware
    participant LG as LangGraph Workflow
    participant GROQ as Groq API (gemma2/llama-3.3)
    participant DB as Supabase PostgreSQL

    QA->>FE: Submit New Complaint Form (Product, Batch #, Defect details, Photos)
    FE->>BE: POST /api/v1/complaints
    BE->>AUD: Capture Ingestion Event (User ID, IP, Payload Hash)
    AUD->>DB: Write to immutable audit_logs
    BE->>DB: Save initial complaint (Status: RECEIVED)
    BE->>LG: Trigger AI Triage Workflow (complaint_id)
    
    rect rgb(240, 248, 255)
        note right of LG: LangGraph Execution Phase
        LG->>GROQ: Call gemma2-9b-it for fast entity extraction & initial severity rating
        GROQ-->>LG: Extracted JSON (Product, Lot, Symptom, Initial Severity)
        LG->>GROQ: Call llama-3.3-70b-versatile with Historical Context for RCA & CAPA recommendation
        GROQ-->>LG: Synthesis Output (Root Cause Candidates, CAPA Draft, AE Flag)
    end

    LG->>DB: Store AI Triage Analysis (Status: TRIAGED_AWAITING_REVIEW)
    BE-->>FE: Return Complaint Record + AI Analysis
    FE-->>QA: Render Interactive Triage Workbench (AI recommendations pre-filled)

    QA->>FE: Review & Provide E-Signature Approval (Password + Reason)
    FE->>BE: POST /api/v1/complaints/{id}/approve (E-Sig Payload)
    BE->>AUD: Verify E-Sig Hash & Log 21 CFR Part 11 Approval
    AUD->>DB: Write Approval Audit Entry
    BE->>DB: Update Complaint Status: CAPA_APPROVED
    BE-->>FE: Confirmation & Updated Dashboard State
```

---

## 4. Key Component Responsibilities

### 4.1 Frontend Component Layer
- **State Management**: Redux Toolkit slices manage user session, pending complaints list, active complaint workspace, AI triage recommendations, and live audit logs.
- **UI Architecture**: Google Inter font hierarchy, custom high-contrast status tags (Critical: Red, Major: Amber, Minor: Blue, Compliance Verified: Emerald Green).
- **Form Controls**: Controlled components with strict validation for lot numbers, drug expiration dates, and file attachment uploads.

### 4.2 FastAPI Gateway Layer
- **Asynchronous Execution**: Native `async/await` handling across all API routes to maximize throughput during concurrent AI requests.
- **Audit Interceptor**: Custom FastAPI middleware capturing raw request headers, body checksums, user identities, and response codes into the `audit_logs` table before finalizing responses.
- **OAuth2 & JWT Security**: Bearer token validation with RBAC (Role-Based Access Control) scopes (`complaints:write`, `triage:approve`, `audit:read`).

### 4.3 Database Layer (Supabase & Alembic)
- **Database Engine**: PostgreSQL on Supabase providing high performance, native JSONB support for AI outputs, and RLS (Row Level Security).
- **Schema Control**: Alembic manages all database migrations cleanly via Python migration files. Zero raw DDL scripts executed manually in production.

### 4.4 AI Orchestration & LLM Layer (LangGraph + Groq)
- **LangGraph StateGraph**: Maintains stateful execution context as the complaint moves through multi-step AI evaluation.
- **Groq Dual Model Integration**:
  - `gemma2-9b-it`: Blazing fast sub-second categorization and entity extraction.
  - `llama-3.3-70b-versatile`: Contextual understanding over large historical complaint records, regulatory risk assessment, and detailed root cause reasoning.

---

## 5. Security & Regulatory Compliance (21 CFR Part 11)

1. **Authentication & Authorization**: Mandatory MFA capabilities, session timeout after 15 minutes of inactivity.
2. **Data Integrity (ALCOA+)**: All data records are immutable. Updates generate new audit records rather than overwriting existing table rows.
3. **Electronic Signatures**: E-signatures require re-entering primary credentials along with a specified rationale for approval.
4. **Encryption**: AES-256 at rest in Supabase, TLS 1.3 in transit.
