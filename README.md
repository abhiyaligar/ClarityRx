# 🧪 ClarityRx — AI-Powered Customer Complaint Management System
### API & FDF Quality Assurance Module | Pharmaceutical Manufacturing

[![Pharma GxP](https://img.shields.io/badge/Pharma-GMP%20%2F%2021%20CFR%20Part%2011-blue)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/PRD.md)
[![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Redux%20Toolkit-indigo)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/frontend-architecture.md)
[![Styling](https://img.shields.io/badge/Styling-TailwindCSS%20v3%20Stable-sky)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/frontend-architecture.md)
[![Backend](https://img.shields.io/badge/Backend-FastAPI%20Async-emerald)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/backend-architecture.md)
[![Migrations](https://img.shields.io/badge/Database-Supabase%20PostgreSQL%20%2B%20Alembic-orange)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/database-architecture.md)
[![AI Engine](https://img.shields.io/badge/AI%20Orchestration-LangGraph%20%2B%20Groq%20Cloud-purple)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/ai-agent-architecture.md)

---

## 📌 Executive Overview

In pharmaceutical manufacturing—specifically for **Active Pharmaceutical Ingredients (API)** and **Finished Dosage Forms (FDF)**—customer complaints require rapid intake, precise defect classification, and compliant risk triage under **FDA 21 CFR Part 11**, **EU Annex 11**, and **GMP (Good Manufacturing Practice)** guidelines.

**ClarityRx** is a state-of-the-art AI-powered platform featuring a split-screen workspace that integrates a structured **Log Customer Complaint** intake form with an interactive, conversational **LangGraph AI Copilot**.

---

## ✨ Key Features

- 📄 **Simple OCR Document Ingestion**: Drag & drop scanned PDF complaint reports, lab results, or customer emails into the Copilot chat for automatic entity extraction.
- 💬 **Conversational Field Editing & State Preservation**: Natural language field corrections (e.g., *"Sorry, the batch number is AMX240602"*) trigger target field updates while **preserving all other populated fields** and re-evaluating the AI Risk Assessment if applicable.
- ⚡ **Groq Dual-LLM Strategy**:
  - `gemma2-9b-it`: Ultra-fast sub-second entity extraction and initial risk triage.
  - `llama-3.3-70b-versatile`: Deep contextual reasoning, 5-Why Root Cause Analysis (RCA) synthesis, and draft CAPA action generation.
- 🔒 **21 CFR Part 11 Compliance & Immutable Ledger**: Password-authenticated electronic signatures, append-only `audit_logs` in Supabase PostgreSQL, and zero raw DDL database schema migrations managed via **Alembic**.
- 🎨 **Medical Design System**: Google Inter font hierarchy, pharma-grade color tokens (Critical: Red, Major: Amber, Minor: Blue), and TailwindCSS v3 stable styling.

---

## 🛠️ Technology Stack

| Layer | Technology | Key Details |
| :--- | :--- | :--- |
| **Frontend UI** | React 19 (Vite) | Single Page Application (SPA) |
| **State Management** | Redux Toolkit (RTK) | Centralized slices (`auth`, `complaint`) |
| **Styling & Typography** | TailwindCSS v3.4 (Stable) | Google Inter Font Family (`'Inter', sans-serif`) |
| **Icons** | Lucide React | Clean medical & compliance SVG icon set |
| **Backend API** | FastAPI (Python 3.11+) | Async RESTful Gateway with Pydantic V2 data validation |
| **Database** | PostgreSQL on Supabase | Row Level Security (RLS) & JSONB for AI outputs |
| **Database Migrations** | Alembic | Version-controlled database schema migrations |
| **AI Orchestration** | LangGraph Engine | StateGraph workflow with Human-in-the-Loop checkpointer |
| **LLM Inference Engine** | Groq Cloud API | `llama-3.3-70b-versatile` & `gemma2-9b-it` |
| **Document Processing** | PyPDF2 / pdfplumber / Tesseract | Simple OCR text extraction pipeline |

---

## 📂 Project Directory Structure

```
Auto_complaint/
├── .env                          # Root environment variables for local dev
├── .env.example                  # Environment variables template
├── .gitignore                    # Global repository gitignore
├── README.md                     # Global project documentation
├── docs/                         # Comprehensive Architecture Specs
│   ├── PRD.md                    # Product Requirements Document
│   ├── system-architecture.md   # End-to-End System Topology & Mermaid Flow
│   ├── database-architecture.md # PostgreSQL ERD, Schemas & Alembic Strategy
│   ├── backend-architecture.md  # FastAPI Endpoints, Middleware & OCR Services
│   ├── frontend-architecture.md # React + Redux Architecture & Split-Screen UI
│   └── ai-agent-architecture.md # LangGraph Graph Topology & Groq LLM Setup
├── frontend/                     # React 19 + Redux Toolkit + TailwindCSS v3
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx               # Router with react-router-dom v7
│       ├── index.css
│       ├── components/
│       │   ├── ProtectedRoute.jsx
│       │   ├── Navbar.jsx
│       │   ├── ComplaintForm.jsx
│       │   ├── CopilotDrawer.jsx
│       │   ├── RiskAssessmentCard.jsx
│       │   └── ESignModal.jsx
│       ├── pages/
│       │   ├── LoginPage.jsx
│       │   ├── SignupPage.jsx
│       │   └── DashboardPage.jsx  # Split-screen workspace
│       ├── services/
│       │   ├── api.js             # Axios instance with JWT interceptor
│       │   ├── authService.js
│       │   └── complaintService.js
│       └── store/
│           ├── index.js
│           └── slices/
│               ├── authSlice.js
│               └── complaintSlice.js
└── backend/                      # FastAPI + Alembic Workspace
    ├── requirements.txt
    ├── alembic.ini
    ├── alembic/
    │   ├── env.py
    │   ├── script.py.mako
    │   └── versions/
    │       ├── 0001_create_users_table.py
    │       ├── ea21c5614c13_create_complaints_table.py
    │       ├── 81166ec4f443_create_ocr_documents_table.py
    │       └── 962682d69514_add_uniqueness_hash_to_complaints.py
    └── app/
        ├── __init__.py
        ├── main.py               # FastAPI application entrypoint
        ├── config.py             # Pydantic BaseSettings (.env loader)
        ├── api/
        │   └── v1/
        │       ├── __init__.py
        │       ├── auth.py       # Auth endpoints (signup, login, me)
        │       ├── complaints.py # Complaint CRUD endpoints
        │       └── ocr.py        # OCR document upload endpoint
    ├── core/
    │   ├── __init__.py
    │   ├── security.py       # JWT + bcrypt utilities
    │   └── hash.py           # SHA-256 uniqueness hash for dedup
        ├── db/
        │   ├── __init__.py
        │   ├── base.py           # SQLAlchemy DeclarativeBase
        │   └── session.py        # Async engine + session factory
        ├── models/
        │   ├── __init__.py
        │   ├── user.py           # User ORM model
        │   ├── complaint.py      # Complaint ORM model
        │   └── ocr_document.py   # OcrDocument ORM model
        ├── schemas/
        │   ├── __init__.py
        │   ├── auth.py           # Pydantic v2 auth schemas
        │   ├── complaint.py      # Complaint Pydantic schemas
        │   └── ocr.py            # OCR Pydantic schemas
        └── services/
            ├── __init__.py
            └── ocr_service.py    # Simple OCR extraction
```

---

## 🚀 Getting Started

### 1. Prerequisites
- **Node.js**: v18.x or v20.x
- **Python**: v3.11+
- **Groq API Key**: Obtain from [Groq Cloud Console](https://console.groq.com/)
- **Supabase Account**: PostgreSQL database credentials

### 2. Environment Configuration
Copy `.env.example` to `.env` in the root workspace, `frontend/`, and `backend/`:

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Fill in your `GROQ_API_KEY`, `SUPABASE_URL`, and `DATABASE_URL` in `.env`.

### 3. Backend Setup
Navigate to the `backend/` directory, create a virtual environment, and install dependencies:

```bash
cd backend
python -m venv venv

# On Windows PowerShell:
.\venv\Scripts\Activate.ps1

# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
```

Run Alembic database migrations:
```bash
alembic upgrade head
```

Start the FastAPI development server:
```bash
uvicorn app.main:app --reload --port 8000
```
FastAPI interactive Swagger documentation will be accessible at [http://localhost:8000/docs](http://localhost:8000/docs).

### 4. Frontend Setup
In a separate terminal, navigate to the `frontend/` directory and install packages:

```bash
cd frontend
npm install
```

Start the Vite development server:
```bash
npm run dev
```
The React frontend application will launch at [http://localhost:3000](http://localhost:3000).

---

## 📚 Technical Documentation Quick Links

- 📋 [Product Requirements Document (PRD.md)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/PRD.md)
- 🏗️ [System Architecture (system-architecture.md)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/system-architecture.md)
- 🗄️ [Database Architecture & Alembic (database-architecture.md)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/database-architecture.md)
- ⚙️ [Backend Architecture (backend-architecture.md)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/backend-architecture.md)
- 🎨 [Frontend Architecture & UI (frontend-architecture.md)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/frontend-architecture.md)
- 🤖 [AI Agent Architecture (ai-agent-architecture.md)](file:///c:/Users/91974/Desktop/Auto_complaint/docs/ai-agent-architecture.md)

---

## 🛡️ Regulatory & Security Notice

This application is designed to comply with **FDA 21 CFR Part 11** guidelines for electronic records and signatures. All state-changing actions are logged immutably in the `audit_logs` table. Database schema changes must be performed exclusively via **Alembic migrations**.
