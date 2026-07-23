from typing import Any, Optional

from pydantic import BaseModel


class CopilotProcessRequest(BaseModel):
    complaint_id: str
    user_prompt: Optional[str] = None
    raw_text: Optional[str] = None
    current_form_state: Optional[dict[str, Any]] = None


class CopilotProcessResponse(BaseModel):
    updated_form_state: dict[str, Any]
    severity: Optional[str] = None
    suggested_next_action: Optional[str] = None
    initial_risk_assessment: Optional[str] = None
    copilot_response: Optional[str] = None
    updated_fields: Optional[list[str]] = None
