# System Architecture Specification
## AI-Powered Customer Complaint Management System (API & FDF QA)

---

## 1. Overview

The **Pharma AI Complaint Management System** features a split-screen workspace integrating a structured **API & FDF Quality Assurance Form** with an interactive **AIVOA Copilot** powered by **LangGraph**, **FastAPI**, **Supabase PostgreSQL**, **Alembic**, and **Groq Cloud** (`llama-3.3-70b-versatile` & `gemma2-9b-it`).

The architecture includes an **Auth subsystem** (login/signup/JWT), a **Simple OCR Pipeline** for PDF/Image complaint processing, and a **Conversational State Patching Loop** for real-time field edits via chat while preserving active form state.

> **Implementation status:** Auth ✅, Complaint CRUD ✅, OCR ✅, LangGraph Agent Engine ✅. Frontend Copilot Chat Interface 🔜 planned.

---

## 2. System Topology Diagram

```mermaid
graph TD
    subgraph Client Layer [Frontend - React + Redux Toolkit]
        UI_AUTH[Auth Pages\n- Login\n- Signup\n- JWT Persistence]
        UI_FORM[Log Customer Complaint Form\n- Product & Batch\n- Facility & NPM\n- Defect & Risk Assessment]
        UI_COPILOT[AIVOA Copilot Chat Drawer\n- Text Paste & File Upload]
        REDUX_STORE[Redux Store\n- Auth State\n- Active Form State\n- Edit History\n- Risk Matrix]
        PROTECTED[ProtectedRoute\n- Auth Guard]

        UI_AUTH <--> REDUX_STORE
        PROTECTED --> UI_FORM
        PROTECTED --> UI_COPILOT
        UI_FORM <--> REDUX_STORE
        UI_COPILOT <--> REDUX_STORE
    end

    subgraph Backend Gateway [FastAPI Micro-Service]
        FASTAPI_ROUTER[FastAPI Gateway Router]
        AUTH_SERVICE[Auth Service\n- JWT Sign / Verify\n- Password Hashing]
        OCR_ENGINE[Simple OCR Engine\n- pdfplumber / Tesseract]
        AUDIT_MW[21 CFR Part 11 Audit Trail Interceptor]
        COMPLAINT_SERVICE[Complaint Ledger Service]
        AGENT_RUNNER[LangGraph Copilot Execution Service]

        UI_AUTH -->|POST /auth/signup| AUTH_SERVICE
        UI_AUTH -->|POST /auth/login| AUTH_SERVICE
        AUTH_SERVICE -->|JWT Token| UI_AUTH
        UI_COPILOT -->|PDF / Image Upload| OCR_ENGINE
        OCR_ENGINE -->|Extracted Text| AGENT_RUNNER
        UI_COPILOT -->|Chat Edit Message| AGENT_RUNNER
        AGENT_RUNNER --> AUDIT_MW
        COMPLAINT_SERVICE --> AUDIT_MW
    end

    subgraph AI Engine [LangGraph & Groq LLM Cloud]
        LG_WORKFLOW[LangGraph StateGraph Engine]
        NODE_EXTRACT[Entity Extraction Node - gemma2-9b-it]
        NODE_EDIT[Copilot Edit & Patch Node - gemma2-9b-it]
        NODE_REASON[Risk Assessment & RCA Node - llama-3.3-70b-versatile]

        AGENT_RUNNER --> LG_WORKFLOW
        LG_WORKFLOW --> NODE_EXTRACT
        LG_WORKFLOW --> NODE_EDIT
        LG_WORKFLOW --> NODE_REASON
    end

    subgraph Storage & Ledger [Supabase PostgreSQL & Storage]
        SUPABASE_DB[(Supabase PostgreSQL Database)]
        SUPABASE_USERS[(users - Auth Table)]
        SUPABASE_FILES[(Supabase Storage - OCR Documents)]
        AUDIT_LEDGER[(audit_logs - Immutable 21 CFR Part 11)]

        AUTH_SERVICE --> SUPABASE_USERS
        COMPLAINT_SERVICE --> SUPABASE_DB
        OCR_ENGINE --> SUPABASE_FILES
        AUDIT_MW --> AUDIT_LEDGER
    end
```

---

## 3. Detailed Processing Loops

### 3.1 Document OCR Ingestion Loop
1. **Upload**: User drops PDF complaint report or image file into the AIVOA Copilot file area.
2. **Extraction**: FastAPI routes document to `OCR Engine` (`pdfplumber` / `pytesseract`). Text is extracted clean of formatting artifacts.
3. **Parsing**: Extracted text is fed to LangGraph `Entity Extraction Node` using Groq `gemma2-9b-it`.
4. **Form Patch**: Extracted fields (Customer Name, Product Name, Strength, Lot #, Affected Quantity, Mfg/Expiry Dates, Site Block, Defect Description) populate Redux store and update UI fields automatically.

### 3.2 Conversational Copilot Edit Loop (Preserving State)
1. **User Edit Intent**: User types *"Sorry, the batch number is XYZ1234"* in the Copilot chat.
2. **Intent Parsing**: LangGraph `CopilotEditNode` analyzes the instruction against the current `ComplaintAgentState`.
3. **Targeted Field Delta**: Identifies target field `batch_number: "XYZ1234"` without resetting other fields.
4. **State Merge**: Performs dictionary merge `state.form_data.update(delta)`.
5. **Re-Evaluation**: Triggers `RiskTriageNode` (`llama-3.3-70b-versatile`) to verify if the new batch changes the severity rating or next action recommendation.
6. **UI Update**: Redux store emits updated batch number and refreshed AI Risk Assessment card to the React UI in real-time.

---

## 4. QMS Ledger Commitment Flow

When the user clicks **Commit to QMS Ledger**:
1. E-Signature modal prompts for QA Lead credentials and approval reason.
2. FastAPI validates authentication, computes SHA-256 hash of form state + user ID + timestamp.
3. Transaction commits complaint to `complaints` table (Status: `READY_TO_COMMIT` $\rightarrow$ `COMMITTED`).
4. Immutable audit record is written to `audit_logs`.
