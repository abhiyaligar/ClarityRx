# AI Agent Architecture Specification
## LangGraph StateGraph & Groq Dual-LLM Pipeline

---

## 1. Executive Summary

The AI Agent subsystem automates complaint ingestion, triage, regulatory risk evaluation, root cause analysis, and CAPA generation. Orchestrated by **LangGraph**, the agentic engine utilizes a two-tier LLM strategy on **Groq**:
1. **`gemma2-9b-it`**: Fast, lightweight model for instant entity extraction, symptom categorization, and initial severity scoring (sub-second latency).
2. **`llama-3.3-70b-versatile`**: High-capacity contextual model for deep domain reasoning, historical complaint correlation, 5-Why Root Cause Analysis (RCA) synthesis, and draft CAPA generation.

The agent enforces a **Human-in-the-Loop (HITL)** approval step before any AI recommendation is finalized into the official GxP audit record.

---

## 2. LangGraph StateGraph Workflow Architecture

```mermaid
graph TD
    START([Complaint Ingested]) --> NODE1[Node 1: ExtractEntitiesNode\nModel: Groq gemma2-9b-it]
    NODE1 --> NODE2[Node 2: RiskTriageNode\nModel: Groq gemma2-9b-it]
    NODE2 --> NODE3[Node 3: HistoricalMatcherNode\nSQL / Vector Search vs Past Complaints & Batches]
    NODE3 --> NODE4[Node 4: RootCauseReasoningNode\nModel: Groq llama-3.3-70b-versatile]
    NODE4 --> NODE5[Node 5: CAPAGeneratorNode\nModel: Groq llama-3.3-70b-versatile]
    NODE5 --> CONDITIONAL{Is Adverse Event\nor Critical Severity?}
    
    CONDITIONAL -->|Yes| NODE_PV[Node 5b: FlagPharmacovigilance\nDraft MedWatch 3500A Form]
    CONDITIONAL -->|No| INTERRUPT[Node 6: HumanInTheLoopInterrupt\nQA Lead Review Workbench]
    NODE_PV --> INTERRUPT

    INTERRUPT -->|QA Approves with E-Sign| SAVE_DB[(Persist to Supabase & Audit Logs)]
    INTERRUPT -->|QA Overrides & Modifies| UPDATE_STATE[Update State Graph] --> SAVE_DB
    SAVE_DB --> END([Workflow Completed])
```

---

## 3. LangGraph State Definition

The agent state is defined using Python's `TypedDict` to ensure strict typing across all graph nodes:

```python
from typing import TypedDict, List, Dict, Any, Optional

class ComplaintAgentState(TypedDict):
    complaint_id: str
    raw_text: str
    product_code: Optional[str]
    batch_number: Optional[str]
    incident_date: str
    
    # Node 1 Output (gemma2-9b-it)
    extracted_entities: Dict[str, Any]
    
    # Node 2 Output (gemma2-9b-it)
    initial_severity: str  # CRITICAL, MAJOR, MINOR
    is_adverse_event: bool
    ae_symptoms: List[str]
    
    # Node 3 Output (Database Matcher)
    historical_matches: List[Dict[str, Any]]
    
    # Node 4 & 5 Outputs (llama-3.3-70b-versatile)
    five_whys_analysis: List[str]
    probable_root_cause: str
    recommended_capas: List[Dict[str, Any]]
    pv_draft_report: Optional[Dict[str, Any]]
    
    # Human Review & E-Signature Checkpoint
    is_approved_by_qa: bool
    qa_reviewer_id: Optional[str]
    qa_override_notes: Optional[str]
    esign_signature_hash: Optional[str]
```

---

## 4. Node Breakdown & LLM Prompts

### 4.1 Node 1: Entity Extraction (`gemma2-9b-it`)
- **Task**: Extract structured entities from raw complaint text.
- **Model**: `gemma2-9b-it` via Groq.
- **Output Schema**: Pydantic JSON schema containing `product_name`, `lot_number`, `packaging_defect`, `dosage_issue`, `patient_symptoms`.

#### Prompt Template (`prompts.py`):
```text
System: You are an expert Pharmaceutical QA Intake Assistant. Extract entities from the customer complaint description into strict JSON.
Constraint: Return ONLY valid JSON matching the target schema. Do not invent lot numbers or product names if missing.

Input Complaint:
{raw_text}
```

### 4.2 Node 4 & 5: RCA & CAPA Synthesis (`llama-3.3-70b-versatile`)
- **Task**: Perform deep domain reasoning, analyze batch manufacturing history, generate 5-Why root cause chain, and propose Corrective and Preventive Actions (CAPA).
- **Model**: `llama-3.3-70b-versatile` via Groq.

#### Prompt Template (`prompts.py`):
```text
System: You are a Lead Pharmaceutical Quality Engineer specializing in GMP standards, ISO 13485, and 21 CFR Part 211 compliance.

Complaint Summary: {extracted_entities}
Severity Level: {initial_severity}
Historical Batch Records & Similar Incidents: {historical_matches}

Instructions:
1. Conduct a rigorous 5-Why Root Cause Analysis for this complaint.
2. Determine the primary probable root cause (e.g., Equipment Calibration, Raw Material Sub-Potency, Packaging Line Seal Integrity, Human Error).
3. Propose specific Corrective Actions (immediate containment) and Preventive Actions (long-term elimination).
4. Format your output strictly in JSON.
```

---

## 5. Human-in-the-Loop (HITL) & E-Signature Checkpoint

LangGraph's native `interrupt` mechanic pauses execution after `CAPAGeneratorNode`:

```python
from langgraph.checkpoint.memory import MemorySaver
from langgraph.graph import StateGraph, END

# Define graph structure
builder = StateGraph(ComplaintAgentState)

builder.add_node("extract_entities", extract_entities_node)
builder.add_node("risk_triage", risk_triage_node)
builder.add_node("historical_matcher", historical_matcher_node)
builder.add_node("rca_reasoning", rca_reasoning_node)
builder.add_node("capa_generator", capa_generator_node)
builder.add_node("human_review", human_review_node)

# Flow edges
builder.set_entry_point("extract_entities")
builder.add_edge("extract_entities", "risk_triage")
builder.add_edge("risk_triage", "historical_matcher")
builder.add_edge("historical_matcher", "rca_reasoning")
builder.add_edge("rca_reasoning", "capa_generator")
builder.add_edge("capa_generator", "human_review")
builder.add_edge("human_review", END)

# Checkpointer for Human-in-the-Loop state persistence
checkpointer = MemorySaver()
graph_app = builder.compile(checkpointer=checkpointer, interrupt_before=["human_review"])
```

When `graph_app.invoke()` reaches `human_review`, execution pauses. The state is saved in PostgreSQL. Once the QA Lead reviews the findings on the React Redux Triage Workbench and attaches their e-signature, FastAPI triggers `graph_app.update_state()` and resumes the graph to finalize persistence.

---

## 6. Groq Resilience & Fallback Strategy

1. **Rate Limit Management**: Automatic exponential backoff with jitter when Groq API returns HTTP 429.
2. **Output Guardrails**: Pydantic validation on LLM JSON output. If parsing fails, retry once with an explicit schema error prompt.
3. **Model Fallback**: If `llama-3.3-70b-versatile` experiences transient timeouts, fallback gracefully to `llama-3.1-70b-versatile` or `gemma2-9b-it` while notifying the QA lead via state flags.
