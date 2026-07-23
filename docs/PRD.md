# Product Requirements Document (PRD)
## AI-Powered Customer Complaint Management System (Pharma Tech)

---

## 1. Executive Summary

In pharmaceutical manufacturing, customer complaints range from minor packaging blemishes to critical drug quality defects and life-threatening adverse events. Today, quality assurance (QA) and regulatory compliance teams face manual bottlenecking in processing complaints, analyzing root causes, assigning CAPA (Corrective and Preventive Action) plans, and complying with stringent regulatory mandates such as **FDA 21 CFR Part 11**, **EU Annex 11**, and **GMP (Good Manufacturing Practice)** guidelines.

This project delivers an **AI-Powered Customer Complaint Management System** tailored specifically for pharmaceutical manufacturers. Utilizing high-throughput, low-latency LLMs (`llama-3.3-70b-versatile` for complex context & reasoning and `gemma2-9b-it` for fast classification via Groq) orchestrated by **LangGraph**, the platform automates complaint ingestion, severity triage, root cause recommendation, adverse event detection, and CAPA workflow tracking, while maintaining 100% immutable audit logging and electronic signature support.

---

## 2. Objectives & Success Metrics

### 2.1 Core Objectives
- **Reduce Intake & Triage Time**: Cut initial complaint categorization time from hours to under 30 seconds.
- **Ensure Compliance Integrity**: Enforce ALCOA+ (Attributable, Legible, Contemporaneous, Original, Accurate) compliance and 21 CFR Part 11 electronic records/signatures.
- **Accelerate Pharmacovigilance Identification**: Instantly flag complaints containing suspected Adverse Events (AEs) for 15-day FDA reporting compliance.
- **Drive Root Cause Efficiency**: Provide AI-driven recommendations based on historical batch records, deviation logs, and past CAPAs.

### 2.2 Key Performance Indicators (KPIs)
- **Mean Time to Close (MTTC)**: Reduction of complaint lifecycle duration by at least 45%.
- **Classification Accuracy**: Over 95% alignment between AI initial triage and QA Lead final validation.
- **Audit Readiness**: 100% trace-ability from customer submission -> AI reasoning -> CAPA execution -> Electronic signature sign-off.

---

## 3. User Personas & Permissions (RBAC)

| Role | Persona Description | Core System Capabilities |
| :--- | :--- | :--- |
| **QA Intake Specialist** | Log complaints from hospitals, distributors, or patients. | Intake creation, document attachment, initial submission. |
| **Quality Assurance (QA) Lead** | Reviews AI triage recommendations, assigns severity, approves RCA & CAPA plans. | Triage review, override authority, e-signature approval, CAPA assignment. |
| **Pharmacovigilance (PV) Officer** | Monitors safety signals, manages adverse event escalations. | Review AE flags, export FDA Form 3500A (MedWatch) draft reports. |
| **CAPA Owner / Investigator** | Conducts technical investigation on batch records, packaging, or lab tests. | Root cause logging, 5-Why analysis, action item execution. |
| **Compliance Auditor (External/Internal)** | Reviews immutable logs during regulatory inspections. | Read-only access to full Audit Trails, verification logs, and history. |

---

## 4. Key Functional Requirements

### 4.1 Multi-Channel Complaint Ingestion
- **Digital Form / Web Portal**: Structured complaint entry (Patient details, Product Name, Lot/Batch Number, Expiration Date, Complaint Description, Photos/Documents).
- **Batch Record Auto-Link**: Automatic cross-referencing of Lot/Batch numbers with product manufacturing master records.

### 4.2 AI-Driven Automated Triage & Risk Categorization
- **Severity Scoring**:
  - **Critical**: Contamination, incorrect dosage, life-threatening adverse event, mislabeling of potent drug.
  - **Major**: Damaged seals, missing package inserts, non-critical sub-potency, repeated minor packaging defects.
  - **Minor**: Cosmetic box scuffs, external shipper damage without product container breach.
- **Adverse Event (AE) Flagging**: Automated extraction of patient symptoms; automatic alert sent to Pharmacovigilance if FDA 15-day expedited reporting threshold is triggered.
- **Groq Dual-LLM Strategy**:
  - `gemma2-9b-it`: Fast structured extraction & initial classification.
  - `llama-3.3-70b-versatile`: Deep contextual reasoning, historical complaint correlation, and RCA draft synthesis.

### 4.3 Root Cause Analysis (RCA) & CAPA Workflow
- **Ishikawa (Fishbone) & 5-Whys Template**: AI populates initial candidate root causes based on batch history and past complaints.
- **CAPA Action Items**: Task assignment for containment, corrective action, and preventive action with mandatory duedates and escalations.
- **Human-In-The-Loop Approval**: AI suggests actions, but final sign-off requires human QA e-signature.

### 4.4 21 CFR Part 11 Compliance & Audit Trail
- **Immutable Audit Logging**: Every field change, state transition, and AI interaction logs:
  - Timestamp (UTC)
  - User ID & Role
  - Action Type (Create, Update, AI Suggestion, E-Sign Approval)
  - Old Value vs. New Value
  - Reason for Change
- **Electronic Signatures**: Dual-factor authentication prompt (Password / PIN re-entry) with typed rationale before state changes to "Closed" or "CAPA Approved".

### 4.5 Analytics & Compliance Dashboard
- Complaint metrics grouped by Product Line, Batch Number, Manufacturing Site, and Defect Category.
- Overdue CAPA tracker with automated email/in-app alert notifications.
- Regulatory Inspection Mode: One-click export of complete complaint file (PDF/ZIP with audit hashes).

---

## 5. Non-Functional Requirements

- **Performance & Latency**: LLM inference processing complete within 3 seconds using Groq infrastructure.
- **Security**: Data encrypted at rest (AES-256) and in transit (TLS 1.3). Supabase Row Level Security (RLS) enabled.
- **Availability**: 99.9% uptime SLA.
- **Data Integrity**: Zero hard deletes allowed. All records are soft-deleted or archived with version history.

---

## 6. Document Roadmap & Architecture Alignment

This PRD is supported by specialized technical architectural specifications:
- [system-architecture.md](file:///c:/Users/91974/Desktop/Auto_complaint/docs/system-architecture.md) — System Topology, Data Flow & Component Interaction.
- [database-architecture.md](file:///c:/Users/91974/Desktop/Auto_complaint/docs/database-architecture.md) — Schema Design, Supabase Postgres & Alembic Strategy.
- [backend-architecture.md](file:///c:/Users/91974/Desktop/Auto_complaint/docs/backend-architecture.md) — FastAPI Project Structure, Endpoints & Security.
- [frontend-architecture.md](file:///c:/Users/91974/Desktop/Auto_complaint/docs/frontend-architecture.md) — React, Redux Toolkit & Inter Font UI Guidelines.
- [ai-agent-architecture.md](file:///c:/Users/91974/Desktop/Auto_complaint/docs/ai-agent-architecture.md) — LangGraph Graph Nodes, Groq Dual-LLM Pipeline.
