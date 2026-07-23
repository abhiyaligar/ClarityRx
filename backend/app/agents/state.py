from typing import Any, Optional

from typing_extensions import TypedDict


class AgentState(TypedDict):
    raw_text: Optional[str]
    user_prompt: Optional[str]
    form_data: dict[str, Any]
    extracted_entities: Optional[dict[str, Any]]
    edit_delta: Optional[dict[str, Any]]
    updated_fields: Optional[list[str]]
    severity: Optional[str]
    suggested_next_action: Optional[str]
    initial_risk_assessment: Optional[str]
    copilot_response: Optional[str]
