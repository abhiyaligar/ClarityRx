import json
from typing import Any

from groq import AsyncGroq

from app.config import settings

groq_client = AsyncGroq(api_key=settings.GROQ_API_KEY)

FAST_MODEL = "llama-3.1-8b-instant"
DEEP_MODEL = "llama-3.3-70b-versatile"

FORM_FIELD_DESCRIPTIONS = {
    "complaint_source": "Complaint Source (Pharmacy, Hospital, Distributor, Direct Patient, Wholesaler)",
    "customer_name": "Customer Name",
    "product_name": "Product Name",
    "product_strength": "Product Strength (e.g. 500 mg)",
    "batch_number": "Batch / Lot Number",
    "affected_quantity": "Affected Quantity (e.g. 12 capsules)",
    "manufacturing_date": "Manufacturing Date (YYYY-MM-DD)",
    "expiry_date": "Expiry Date (YYYY-MM-DD)",
    "originating_site_block": "Originating Site Block (Manufacturing, Packaging, etc.)",
    "impacted_npm": "Impacted Non-Product Materials",
    "complaint_category": "Complaint Category",
    "complaint_description": "Complaint Description",
}

FIELD_KEYS = list(FORM_FIELD_DESCRIPTIONS.keys())


async def extract_entities_node(state: dict[str, Any]) -> dict[str, Any]:
    raw_text = state.get("raw_text", "")
    if not raw_text:
        return {"extracted_entities": {}}

    system_prompt = f"""You are a Pharma QMS data extractor. Extract complaint details from the raw text below.

You MUST return a JSON object containing ALL of the following keys. Use null for any field you cannot determine.

Keys and descriptions:
{json.dumps(FORM_FIELD_DESCRIPTIONS, indent=2)}

Raw text to extract from:
{raw_text}

Rules:
- Include EVERY key from the list above in your JSON response — never skip a key.
- batch_number: copy EXACTLY as written — do not modify or guess. Example: "AMX2204568"
- complaint_source: infer from context ("Pharmacy" if a pharmacy or customer reports, "Hospital" if hospital, "Distributor" if distributor).
- customer_name: extract the organization/entity that reported the complaint. Example: "Apollo Pharmacy"
- product_name: extract the product name exactly. Example: "Newtel-H"
- product_strength: extract the strength/dosage. Example: "500mg"
- expiry_date: output as YYYY-MM-DD if a date is mentioned or can be computed.
- complaint_description: summarize the defect clearly in 5-10 words.
- Return ONLY the JSON object, no other text."""

    response = await groq_client.chat.completions.create(
        model=FAST_MODEL,
        messages=[{"role": "user", "content": system_prompt}],
        response_format={"type": "json_object"},
    )

    raw_content = response.choices[0].message.content
    try:
        entities = json.loads(raw_content)
    except (json.JSONDecodeError, AttributeError):
        entities = {}

    for key in FIELD_KEYS:
        val = entities.get(key)
        if val in (None, "", "null", "None"):
            entities[key] = None

    filtered = {k: v for k, v in entities.items() if k in FIELD_KEYS and v not in (None, "", "null")}
    return {"extracted_entities": filtered}


async def copilot_edit_node(state: dict[str, Any]) -> dict[str, Any]:
    user_prompt = state.get("user_prompt", "")
    current_form = state.get("form_data", {})

    if not user_prompt:
        return {"edit_delta": {}, "updated_fields": [], "copilot_response": "No edit instruction provided."}

    system_prompt = f"""You are an AI assistant for a Pharma QMS Complaint System.

Current form state:
{json.dumps(current_form, indent=2)}

User correction message: "{user_prompt}"

Identify which specific form fields the user wants to update.
Available fields:
{json.dumps(FORM_FIELD_DESCRIPTIONS, indent=2)}

Return ONLY a JSON object with the fields to update and their new values.
Example: {{"batch_number": "XYZ1234"}}
Do NOT include fields that remain unchanged."""

    response = await groq_client.chat.completions.create(
        model=FAST_MODEL,
        messages=[{"role": "user", "content": system_prompt}],
        response_format={"type": "json_object"},
    )

    try:
        delta = json.loads(response.choices[0].message.content)
    except (json.JSONDecodeError, AttributeError):
        delta = {}

    filtered_delta = {k: v for k, v in delta.items() if k in FIELD_KEYS and v}
    updated_keys = list(filtered_delta.keys())

    reply = f"Updated {', '.join(updated_keys)} while keeping existing complaint information." if updated_keys else "No fields were identified for update."

    return {
        "edit_delta": filtered_delta,
        "updated_fields": updated_keys,
        "copilot_response": reply,
    }


async def risk_assessment_node(state: dict[str, Any]) -> dict[str, Any]:
    form_data = {**state.get("form_data", {}), **(state.get("extracted_entities") or {})}

    system_prompt = f"""You are a Pharma QA Risk Assessor. Analyze the complaint details and return a JSON with:

1. "severity": one of "CRITICAL", "MAJOR", or "MINOR"
2. "suggested_next_action": a brief recommended action
3. "initial_risk_assessment": a 2-3 sentence risk narrative

Complaint details:
{json.dumps(form_data, indent=2)}

Return ONLY valid JSON with those three keys.

Severity guidelines:
- CRITICAL: Life-threatening, adverse event, contamination suspected
- MAJOR: Product defect (discoloration, packaging failure), quantity discrepancy
- MINOR: Cosmetic issue, labeling ambiguity, minor documentation"""

    response = await groq_client.chat.completions.create(
        model=DEEP_MODEL,
        messages=[{"role": "user", "content": system_prompt}],
        response_format={"type": "json_object"},
    )

    try:
        assessment = json.loads(response.choices[0].message.content)
    except (json.JSONDecodeError, AttributeError):
        assessment = {}

    return {
        "severity": assessment.get("severity"),
        "suggested_next_action": assessment.get("suggested_next_action"),
        "initial_risk_assessment": assessment.get("initial_risk_assessment"),
    }
