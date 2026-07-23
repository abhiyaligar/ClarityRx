# AI Agent Architecture Specification
## LangGraph StateGraph, Conversational Copilot & OCR Integration

---

## 1. Executive Summary

The **LangGraph AI Agent Subsystem** powers **AIVOA Copilot**. It handles document OCR text ingestion, initial entity extraction, risk triage, and **conversational state editing**.

When a user submits a natural language edit instruction (e.g., *"Sorry, the batch number is XYZ1234"*), LangGraph routes the message through the `CopilotEditNode`, which identifies the field delta, patches the active state while preserving all existing details, and re-evaluates risk metrics using Groq `llama-3.3-70b-versatile`.

---

## 2. Updated LangGraph StateGraph Topology

```mermaid
graph TD
    START([Trigger Input]) --> DISPATCH{Input Type?}
    
    DISPATCH -->|File Upload / PDF| OCR_NODE[Node 0: OCRDocumentExtractorNode\nSimple OCR Text Extraction]
    DISPATCH -->|Raw Text Ingest| EXTRACT_NODE[Node 1: ExtractEntitiesNode\nGroq gemma2-9b-it]
    DISPATCH -->|Chat Edit Instruction| EDIT_NODE[Node 1b: CopilotEditNode\nGroq gemma2-9b-it]

    OCR_NODE --> EXTRACT_NODE
    
    EXTRACT_NODE --> TRIAGE_NODE[Node 2: RiskAssessmentNode\nGroq llama-3.3-70b-versatile]
    
    EDIT_NODE -->|Merge Delta into Form State| TRIAGE_NODE
    
    TRIAGE_NODE --> HITL[Node 3: HumanInTheLoopCheckpoint\nQA Lead Review]
    HITL --> COMMIT([Commit to QMS Ledger])
```

---

## 3. `CopilotEditNode` & State Preservation Logic

The `CopilotEditNode` isolates the target field changes from user chat prompts and merges them into the current state without wiping unmentioned fields.

```python
# app/agents/nodes.py
from typing import Dict, Any
from groq import AsyncGroq
from app.config import settings

groq_client = AsyncGroq(api_key=settings.GROQ_API_KEY)

async def copilot_edit_node(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    LangGraph node that processes natural language field corrections.
    Example prompt: "Sorry, the batch number is XYZ1234"
    """
    user_prompt = state.get("latest_user_prompt", "")
    current_form = state.get("form_data", {})
    
    system_prompt = f"""
    You are an AI assistant for a Pharma QMS Complaint System.
    Current Form State: {current_form}
    User Correction Message: "{user_prompt}"
    
    Identify the specific form fields that need to be updated.
    Return ONLY a JSON dictionary containing the updated keys and new values.
    Example: {{"batchNumber": "XYZ1234"}}
    Do NOT include fields that remain unchanged.
    """
    
    response = await groq_client.chat.completions.create(
        model="gemma2-9b-it",
        messages=[{"role": "user", "content": system_prompt}],
        response_format={"type": "json_object"}
    )
    
    delta_json = response.choices[0].message.content
    
    # Merge delta into current form state while preserving all other keys
    merged_form = {**current_form, **delta_json}
    
    # Return updated state dictionary to LangGraph engine
    return {
        "form_data": merged_form,
        "last_updated_fields": list(delta_json.keys()),
        "copilot_response": f"Updated batch details ({list(delta_json.keys())}) while keeping existing complaint information."
    }
```

---

## 4. Dual-LLM Model Allocation on Groq

| Workflow Stage | Primary LLM | Model Purpose | Latency Target |
| :--- | :--- | :--- | :--- |
| **OCR Entity Extraction** | `gemma2-9b-it` | Fast structured JSON extraction from complaint text | < 1.0 sec |
| **Conversational Edit Parsing** | `gemma2-9b-it` | Intent parsing & field delta extraction | < 0.8 sec |
| **Risk Assessment & Severity** | `llama-3.3-70b-versatile` | Deep domain reasoning, severity rating (`Critical`, `Major`, `Minor`), next action routing | < 2.5 sec |
| **5-Why Root Cause & CAPA** | `llama-3.3-70b-versatile` | Historical complaint correlation & CAPA plan drafting | < 3.0 sec |
