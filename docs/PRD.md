# Product Requirements Document (PRD)
## AI-Powered Customer Complaint Management System (API & FDF Quality Assurance)

---

## 1. Executive Summary

In pharmaceutical manufacturing—specifically for **Active Pharmaceutical Ingredients (API)** and **Finished Dosage Forms (FDF)**—customer complaints range from minor packaging blemishes to critical drug quality defects, physical capsule discoloration, contamination, and life-threatening adverse events.

This project delivers **AIVOA Copilot**, an **AI-Powered Customer Complaint Management System** tailored for pharmaceutical quality assurance. Featuring a split-screen workspace, the platform combines a structured **API & FDF Complaint Logging Form** with an interactive, conversational **LangGraph AI Copilot**.

Key capabilities include:
- **Simple OCR & Document Ingestion**: Upload PDF complaint reports or scanned customer emails for automatic text extraction.
- **Conversational Field Editing & State Preservation**: Natural language field corrections (e.g., *"Sorry, the batch number is AMX240602"*) dynamically update specific form fields and trigger AI risk re-evaluations while leaving all other extracted details intact.
- **21 CFR Part 11 & GxP Compliance**: Immutable audit trails and electronic signature sign-off before committing to the official **QMS Ledger**.

---

## 2. Workspace Layout & Form Specification (API & FDF QA Module)

The primary intake view consists of a split-screen workspace:
- **Left Panel**: Structured **Log Customer Complaint** form with real-time status badges (`Pending Triage` $\rightarrow$ `Ready to Commit` $\rightarrow$ `Committed to QMS Ledger`).
- **Right Panel**: **AIVOA Copilot** (Chat interface powered by LangGraph with file attachment / dropzone).

### 2.1 Form Structure & Sections

#### Section 1: Origin & Customer Details
- **Complaint Source**: Dropdown / text input (e.g., Pharmacy, Hospital, Distributor, Direct Patient).
- **Customer Name**: Text field (e.g., Apollo Pharmacy, St. Jude Hospital).

#### Section 2: Product & Batch Identification
- **Product Name (API/FDF)**: Text field (e.g., Amoxicillin Capsules, Paracetamol API).
- **Product Strength**: Text field (e.g., 500 mg, 250 mg/5 mL).
- **Batch / Lot Number**: Text field with validation against batch manufacturing records (e.g., AMX240602).
- **Affected Quantity**: Text field (e.g., 12 capsules, 5 bottles).
- **Manufacturing Date**: Date picker / extracted text (e.g., March 2026).
- **Expiry Date**: Date picker / extracted text (e.g., February 2028).

#### Section 3: Facility & Material Impact
- **Originating Site Block**: Dropdown (e.g., Manufacturing, Packaging Line 3, API Synthesis Block B).
- **Impacted Non-Product Materials (NPM)**: Text field (e.g., Primary Packaging (Bottle), Blister Foil, Secondary Carton).

#### Section 4: Defect Analysis
- **Complaint Category**: Categorical tag (e.g., Product Defect - Discoloration, Packaging Seal Failure, Ineffective Dosage).
- **Complaint Description**: Synthesized formal QMS description of the defect incident.

#### Section 5: AI Copilot Risk Assessment (Card UI)
- **Severity (Suggested)**: Highlighting badge (`Critical` - Red, `Major` - Amber, `Minor` - Blue).
- **Suggested Next Action**: Action routing recommendation (e.g., *Route to QA Investigation & Issue Replacement*).
- **Initial Risk Assessment**: Contextual narrative breakdown (e.g., *Potential moisture ingress or primary packaging seal failure leading to capsule discoloration*).

#### Section 6: Action Footer
- **Commit to QMS Ledger Button**: Final submission action requiring e-signature confirmation to seal the complaint in the audit ledger.

---

## 3. Conversational Copilot & Interactive Editing Requirements

### 3.1 OCR Document Processing
- Users can drag & drop or attach scanned PDF complaint forms, lab report images, or customer emails into the Copilot chat.
- Simple OCR engine extracts text and feeds it directly to LangGraph for initial entity parsing and form pre-population.

### 3.2 Conversational Field Editing (Edit Tool Mechanism)
- Users can type natural language correction messages into the Copilot prompt at any stage during triage.
- **Example Use Case**:
  - *User Message*: *"Sorry, the batch number is XYZ1234."*
  - *System Action*:
    1. LangGraph `CopilotEditNode` parses intent and identifies target field `batch_number = "XYZ1234"`.
    2. Modifies `batch_number` in state while **preserving all other populated fields** (Product Name, Customer Name, Affected Quantity, etc.).
    3. Triggers targeted AI Risk Assessment re-evaluation if the batch change impacts risk profile (e.g., if `XYZ1234` is an active recalled lot).
    4. Copilot responds with confirmation: *"Batch number updated to XYZ1234. AI Risk Assessment re-evaluated."*

---

## 4. User Roles & Access Control (RBAC)

- **QA Intake Specialist**: Uploads documents, initiates Copilot parsing, uses conversational edits to refine pre-filled fields.
- **QA Lead**: Reviews AI Risk Assessment, executes electronic signature, and clicks **Commit to QMS Ledger**.
- **PV Officer**: Receives automated escalations when adverse event flags are triggered.
- **Auditor**: Full access to read-only complaint timelines, OCR source files, and edit audit trails.
