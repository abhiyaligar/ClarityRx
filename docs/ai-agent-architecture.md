# AI Agent Architecture Specification
## LangGraph StateGraph, Conversational Copilot & OCR Integration

---

## 1. Executive Summary

The **LangGraph AI Agent Subsystem** powers **AIVOA Copilot**. It handles document OCR text ingestion, initial entity extraction, risk triage, and **conversational state editing** via a compiled `StateGraph`.

When a user submits a natural language edit instruction (e.g., *"Sorry, the batch number is XYZ1234"*), LangGraph routes the message through the `copilot_edit_node`, which identifies the field delta, patches the active state while preserving all existing details, and re-evaluates risk metrics using Groq `llama-3.3-70b-versatile`.

**Phase 5 is complete.** The agent engine is implemented in `app/agents/` and exposed via `POST /api/v1/copilot/process`. It uses:
- `llama-3.1-8b-instant` (fast, previously `gemma2-9b-it`) for extraction & edit parsing
- `llama-3.3-70b-versatile` for risk assessment & severity

---

## 2. Updated LangGraph StateGraph Topology

```mermaid
graph TD
    START([Trigger Input]) --> DISPATCH{Input Type?}
    
    DISPATCH -->|File Upload / PDF| OCR_NODE[Node 0: OCRDocumentExtractorNode\nSimple OCR Text Extraction]
    DISPATCH -->|Raw Text Ingest| EXTRACT_NODE[Node 1: ExtractEntitiesNode\nGroq llama-3.1-8b-instant]
    DISPATCH -->|Chat Edit Instruction| EDIT_NODE[Node 1b: CopilotEditNode\nGroq llama-3.1-8b-instant]

    OCR_NODE --> EXTRACT_NODE
    
    EXTRACT_NODE --> TRIAGE_NODE[Node 2: RiskAssessmentNode\nGroq llama-3.3-70b-versatile]
    
    EDIT_NODE -->|Merge Delta into Form State| TRIAGE_NODE
    
    TRIAGE_NODE --> HITL[Node 3: HumanInTheLoopCheckpoint\nQA Lead Review]
    HITL --> COMMIT([Commit to QMS Ledger])
```

---

## 3. LangGraph Nodes & State (`app/agents/`)

### 3.1 State Definition (`state.py`)

```python
# app/agents/state.py
from typing import Any, Optional
from typing_extensions import TypedDict

class ComplaintAgentState(TypedDict):
    complaint_id: str
    raw_text: Optional[str]
    user_prompt: Optional[str]
    form_data: dict[str, Any]
    extracted_entities: dict[str, Any]
    edit_delta: dict[str, Any]
    updated_fields: list[str]
    severity: Optional[str]
    suggested_next_action: Optional[str]
    initial_risk_assessment: Optional[str]
    copilot_response: Optional[str]
```

### 3.2 Node Implementations (`nodes.py`)

Three async nodes are defined:

| Node | Model | Purpose |
| :--- | :--- | :--- |
| `extract_entities_node` | `llama-3.1-8b-instant` | Parse raw text into structured complaint fields (JSON) |
| `copilot_edit_node` | `llama-3.1-8b-instant` | Interpret user edit prompt, return field delta |
| `risk_assessment_node` | `llama-3.3-70b-versatile` | Assess severity (CRITICAL/MAJOR/MINOR), next action, risk narrative |

### 3.3 Graph Definition (`graph.py`)

```python
# app/agents/graph.py
from langgraph.graph import StateGraph, START, END
from app.agents.state import ComplaintAgentState
from app.agents.nodes import extract_entities_node, copilot_edit_node, risk_assessment_node

def should_run_extract(state: ComplaintAgentState) -> str:
    if not state.get("raw_text") and state.get("user_prompt"):
        return "copilot_edit"
    return "extract_entities"

agent_graph = (
    StateGraph(ComplaintAgentState)
    .add_node("extract_entities", extract_entities_node)
    .add_node("copilot_edit", copilot_edit_node)
    .add_node("risk_assessment", risk_assessment_node)
    .add_conditional_edges(START, should_run_extract, {
        "extract_entities": "extract_entities",
        "copilot_edit": "copilot_edit",
    })
    .add_edge("extract_entities", "risk_assessment")
    .add_edge("copilot_edit", "risk_assessment")
    .add_edge("risk_assessment", END)
    .compile()
)
```

### 3.4 API Endpoint (`agent.py`)

The `POST /api/v1/copilot/process` endpoint receives the complaint ID, raw text or user prompt, loads the complaint from DB, invokes the LangGraph, and writes back severity/action/risk fields.

---

## 4. Dual-LLM Model Allocation on Groq

| Workflow Stage | Primary LLM | Model Purpose | Latency Target |
| :--- | :--- | :--- | :--- |
| **OCR Entity Extraction** | `llama-3.1-8b-instant` | Fast structured JSON extraction from complaint text | < 1.0 sec |
| **Conversational Edit Parsing** | `llama-3.1-8b-instant` | Intent parsing & field delta extraction | < 0.8 sec |
| **Risk Assessment & Severity** | `llama-3.3-70b-versatile` | Deep domain reasoning, severity rating (`Critical`, `Major`, `Minor`), next action routing | < 2.5 sec |
| **5-Why Root Cause & CAPA** | `llama-3.3-70b-versatile` | Historical complaint correlation & CAPA plan drafting | < 3.0 sec |
