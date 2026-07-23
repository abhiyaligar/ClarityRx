# Database Architecture Specification
## PostgreSQL (Supabase) & Alembic Migration Strategy

---

## 1. Executive Summary

The database architecture hosted on **Supabase PostgreSQL** supports the **API & FDF Quality Assurance Module**, storing user accounts, structured complaint records, raw and OCR-extracted document text, conversational edit history from **ClarityRx**, and 21 CFR Part 11 compliant audit logs.

> **Current status:** `users`, `complaints`, and `ocr_documents` tables are live via migrations `0001`–`0003`. Remaining tables (copilot_edit_history, ai_analyses, audit_logs) are planned.

---

## 2. Updated Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ complaints : "created_by"
    users ||--o{ audit_logs : "performed_by"
    
    batches ||--o{ complaints : "referenced_in"
    complaints ||--o{ complaint_attachments : "contains"
    complaints ||--o{ ocr_documents : "has_ocr"
    complaints ||--o{ copilot_edit_history : "has_edits"
    complaints ||--o{ ai_analyses : "evaluated_by"
    complaints ||--o{ audit_logs : "audited_in"

    complaints {
        uuid id PK
        string complaint_number UK
        string complaint_source "Pharmacy, Hospital, Distributor"
        string customer_name
        string product_name
        string product_strength
        string batch_number
        string affected_quantity
        date manufacturing_date
        date expiry_date
        string originating_site_block
        string impacted_npm
        string complaint_category
        text complaint_description
        string severity "CRITICAL, MAJOR, MINOR"
        string suggested_next_action
        text initial_risk_assessment
        string uniqueness_hash UK "SHA-256 dedup hash"
        string status "PENDING_TRIAGE, READY_TO_COMMIT, COMMITTED"
        timestamp created_at
        timestamp updated_at
    }

    ocr_documents {
        uuid id PK
        uuid complaint_id FK
        string file_name
        string storage_path
        string mime_type
        text raw_extracted_text
        float ocr_confidence
        timestamp processed_at
    }

    copilot_edit_history {
        uuid id PK
        uuid complaint_id FK
        uuid user_id FK
        text user_prompt "e.g. Sorry the batch no is XYZ1234"
        jsonb target_fields_updated
        jsonb previous_values
        jsonb new_values
        boolean risk_reevaluated
        timestamp edited_at
    }

    ai_analyses {
        uuid id PK
        uuid complaint_id FK
        string primary_model "llama-3.3-70b-versatile"
        string fast_model "gemma2-9b-it"
        jsonb extracted_entities
        string ai_severity_rating
        text suggested_next_action
        text initial_risk_assessment
        timestamp executed_at
    }

    audit_logs {
        uuid id PK
        uuid user_id FK
        string entity_name
        uuid entity_id
        string action_type "CREATE, UPDATE, COPILOT_EDIT, E_SIGN_COMMIT"
        jsonb old_state
        jsonb new_state
        string change_reason
        string esign_signature_hash
        timestamp created_at
    }
```

---

## 3. Detailed Data Dictionary

### 3.1 `complaints` Table
Updated with full API & FDF QA module fields.

```sql
CREATE TABLE complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_number VARCHAR(64) UNIQUE NOT NULL,
    complaint_source VARCHAR(100),
    customer_name VARCHAR(255),
    product_name VARCHAR(255) NOT NULL,
    product_strength VARCHAR(100),
    batch_number VARCHAR(100) NOT NULL,
    affected_quantity VARCHAR(100),
    manufacturing_date DATE,
    expiry_date DATE,
    originating_site_block VARCHAR(150),
    impacted_npm VARCHAR(255), -- Non-Product Materials
    complaint_category VARCHAR(150),
    complaint_description TEXT NOT NULL,
    severity VARCHAR(20) CHECK (severity IN ('CRITICAL', 'MAJOR', 'MINOR')),
    suggested_next_action TEXT,
    initial_risk_assessment TEXT,
    uniqueness_hash VARCHAR(64) UNIQUE,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_TRIAGE'
        CHECK (status IN ('PENDING_TRIAGE', 'READY_TO_COMMIT', 'COMMITTED')),
    created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_complaints_number ON complaints(complaint_number);
CREATE INDEX idx_complaints_batch ON complaints(batch_number);
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE UNIQUE INDEX idx_complaints_uniqueness_hash ON complaints(uniqueness_hash);
```

### 3.2 `ocr_documents` Table
Stores uploaded PDF/image complaint reports and extracted text.

```sql
CREATE TABLE ocr_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES complaints(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    storage_path VARCHAR(500) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    raw_extracted_text TEXT NOT NULL,
    ocr_confidence FLOAT DEFAULT 1.0,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_ocr_complaint ON ocr_documents(complaint_id);
```

### 3.3 `copilot_edit_history` Table
Tracks conversational edits made via ClarityRx.

```sql
CREATE TABLE copilot_edit_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES complaints(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    user_prompt TEXT NOT NULL,
    target_fields_updated JSONB NOT NULL,
    previous_values JSONB NOT NULL,
    new_values JSONB NOT NULL,
    risk_reevaluated BOOLEAN DEFAULT FALSE,
    edited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_copilot_edit_complaint ON copilot_edit_history(complaint_id);
```

---

## 4. Alembic Migration History

| Migration | Status | Description |
| :--- | :--- | :--- |
| `0001_create_users_table.py` | ✅ Applied | Creates `users` table (UUID PK, full_name, email, hashed_password, is_active, timestamps) |
| `ea21c5614c13_create_complaints_table.py` | ✅ Applied | Creates `complaints` table with all API/FDF QA fields, FK to users, auto complaint_number |
| `81166ec4f443_create_ocr_documents_table.py` | ✅ Applied | Creates `ocr_documents` table with FK to complaints, stores extracted text and metadata |
| `962682d69514_add_uniqueness_hash_to_complaints.py` | ✅ Applied | Adds `uniqueness_hash VARCHAR(64) UNIQUE` column for SHA-256 dedup across POST/PATCH/copilot |
| `0004_add_copilot_and_audit_tables.py` | 🔜 Planned | Creates `copilot_edit_history`, `ai_analyses`, `audit_logs` tables |

### Migration Strategy

- All migrations use async Alembic with `run_async_migrations()` in `env.py`
- New models must be imported in `app/models/__init__.py` so Alembic autogenerate discovers them
- Zero raw DDL — all schema changes are version-controlled via Alembic revisions
