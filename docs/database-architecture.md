# Database Architecture Specification
## PostgreSQL (Supabase) & Alembic Migration Strategy

---

## 1. Executive Summary

The database architecture is designed for high reliability, strict data integrity, fast querying, and complete regulatory compliance under **FDA 21 CFR Part 11** and **GxP standards**.

Hosted on **Supabase (PostgreSQL 15+)**, the database leverages relational modeling, JSONB fields for unstructured AI payload storage, Row Level Security (RLS), and an append-only audit trail mechanism. All schema evolution is strictly versioned and executed using **Alembic**.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    users ||--o{ complaints : "created_by"
    users ||--o{ audit_logs : "performed_by"
    users ||--o{ capa_actions : "assigned_to"
    
    products ||--o{ batches : "has_lots"
    batches ||--o{ complaints : "referenced_in"
    
    complaints ||--o{ complaint_attachments : "contains"
    complaints ||--o{ ai_analyses : "evaluated_by"
    complaints ||--o{ investigations : "triggers"
    complaints ||--o{ audit_logs : "audited_in"
    
    investigations ||--o{ capa_actions : "generates"

    users {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        string role "QA_INTAKE, QA_LEAD, PV_OFFICER, CAPA_OWNER, AUDITOR"
        boolean is_active
        timestamp created_at
    }

    products {
        uuid id PK
        string product_code UK
        string trade_name
        string active_ingredient
        string dosage_form
        timestamp created_at
    }

    batches {
        uuid id PK
        uuid product_id FK
        string batch_number UK
        date manufacturing_date
        date expiration_date
        string manufacturing_site
        timestamp created_at
    }

    complaints {
        uuid id PK
        string complaint_number UK "CMP-2026-XXXX"
        uuid batch_id FK
        uuid created_by FK
        string severity "CRITICAL, MAJOR, MINOR"
        string status "RECEIVED, TRIAGED, UNDER_INVESTIGATION, CAPA_PENDING, CLOSED"
        text defect_description
        boolean is_adverse_event
        timestamp incident_date
        timestamp created_at
        timestamp updated_at
    }

    complaint_attachments {
        uuid id PK
        uuid complaint_id FK
        string file_name
        string file_path_supabase
        string file_type
        integer file_size_bytes
        string file_hash_sha256
        timestamp uploaded_at
    }

    ai_analyses {
        uuid id PK
        uuid complaint_id FK
        string primary_model "llama-3.3-70b-versatile"
        string fast_model "gemma2-9b-it"
        jsonb extracted_entities
        string ai_severity_rating
        float confidence_score
        jsonb recommended_rca
        jsonb recommended_capa
        boolean ae_flag_detected
        timestamp executed_at
    }

    investigations {
        uuid id PK
        uuid complaint_id FK
        uuid lead_investigator_id FK
        text root_cause_summary
        jsonb five_whys_analysis
        jsonb ishikawa_categories
        timestamp started_at
        timestamp completed_at
    }

    capa_actions {
        uuid id PK
        uuid investigation_id FK
        uuid assigned_to FK
        string action_type "CORRECTIVE, PREVENTIVE"
        text action_description
        date target_due_date
        string status "OPEN, IN_PROGRESS, PENDING_VERIFICATION, CLOSED"
        timestamp completed_at
    }

    audit_logs {
        uuid id PK
        uuid user_id FK
        string entity_name "complaints, capa_actions, etc."
        uuid entity_id
        string action_type "CREATE, UPDATE, E_SIGN_APPROVE, AI_EXECUTE"
        jsonb old_state
        jsonb new_state
        string change_reason
        string ip_address
        string user_agent
        string esign_signature_hash
        timestamp created_at
    }
```

---

## 3. Data Dictionary & Detailed Schema Specifications

### 3.1 `complaints` Table
Primary table storing customer complaint records.

```sql
CREATE TABLE complaints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_number VARCHAR(64) UNIQUE NOT NULL,
    batch_id UUID REFERENCES batches(id) ON DELETE RESTRICT,
    created_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    severity VARCHAR(20) CHECK (severity IN ('CRITICAL', 'MAJOR', 'MINOR')),
    status VARCHAR(30) NOT NULL DEFAULT 'RECEIVED' 
        CHECK (status IN ('RECEIVED', 'TRIAGED', 'UNDER_INVESTIGATION', 'CAPA_PENDING', 'CLOSED')),
    defect_description TEXT NOT NULL,
    is_adverse_event BOOLEAN DEFAULT FALSE,
    incident_date TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_complaints_number ON complaints(complaint_number);
CREATE INDEX idx_complaints_status ON complaints(status);
CREATE INDEX idx_complaints_batch ON complaints(batch_id);
```

### 3.2 `ai_analyses` Table
Stores output generated by LangGraph utilizing Groq's `gemma2-9b-it` and `llama-3.3-70b-versatile` models.

```sql
CREATE TABLE ai_analyses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    complaint_id UUID REFERENCES complaints(id) ON DELETE CASCADE,
    primary_model VARCHAR(50) NOT NULL DEFAULT 'llama-3.3-70b-versatile',
    fast_model VARCHAR(50) NOT NULL DEFAULT 'gemma2-9b-it',
    extracted_entities JSONB NOT NULL DEFAULT '{}'::jsonb,
    ai_severity_rating VARCHAR(20) NOT NULL,
    confidence_score FLOAT CHECK (confidence_score >= 0.0 AND confidence_score <= 1.0),
    recommended_rca JSONB NOT NULL DEFAULT '[]'::jsonb,
    recommended_capa JSONB NOT NULL DEFAULT '[]'::jsonb,
    ae_flag_detected BOOLEAN DEFAULT FALSE,
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_ai_analyses_complaint ON ai_analyses(complaint_id);
CREATE INDEX idx_ai_analyses_entities ON ai_analyses USING gin (extracted_entities);
```

### 3.3 `audit_logs` Table (Immutable 21 CFR Part 11 Ledger)
This table is strictly **append-only**. UPDATE and DELETE privileges are revoked for application database roles.

```sql
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    entity_name VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action_type VARCHAR(30) NOT NULL 
        CHECK (action_type IN ('CREATE', 'UPDATE', 'E_SIGN_APPROVE', 'AI_EXECUTE', 'DELETE_ATTEMPT')),
    old_state JSONB,
    new_state JSONB,
    change_reason TEXT NOT NULL,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    esign_signature_hash VARCHAR(128),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_audit_entity ON audit_logs(entity_name, entity_id);
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
```

---

## 4. Alembic Database Migration Strategy

### 4.1 Folder Structure
Migrations will live in `backend/alembic/`:

```
backend/
├── alembic.ini
├── alembic/
    ├── env.py
    ├── script.py.mako
    └── versions/
        ├── 0001_initial_schema.py
        ├── 0002_add_ai_analysis_jsonb.py
        └── 0003_part11_audit_triggers.py
```

### 4.2 Alembic Command Execution Workflow

1. **Generate Migration Script** (Auto-detect SQLAlchemy model updates):
   ```bash
   alembic revision --autogenerate -m "create_initial_pharma_tables"
   ```

2. **Apply Migrations**:
   ```bash
   alembic upgrade head
   ```

3. **Rollback Migration** (If required in staging):
   ```bash
   alembic downgrade -1
   ```

---

## 5. Security & Row Level Security (RLS) Policies

Supabase Row Level Security (RLS) policies enforce data partitioning:

- **Auditors**: Can execute `SELECT` across all tables, including `audit_logs`, but cannot execute `INSERT`, `UPDATE`, or `DELETE`.
- **QA Lead**: Full access to update complaints and sign off on CAPA workflows.
- **Application DB User**: Granted `SELECT` and `INSERT` on `audit_logs`, strictly denied `UPDATE` or `DELETE`.
