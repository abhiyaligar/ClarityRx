from datetime import date as date_type
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.agents.graph import agent_graph
from app.api.v1.auth import get_current_user
from app.core.hash import compute_uniqueness_hash
from app.db.session import get_db
from app.models.complaint import Complaint
from app.models.user import User
from app.schemas.agent import CopilotProcessRequest, CopilotProcessResponse

router = APIRouter(prefix="/copilot", tags=["Copilot"])

REQUIRED_FIELDS = {"product_name", "batch_number", "complaint_description"}

GREETING_KEYWORDS = {"hey", "hi", "hello", "what", "how", "who", "test", "help", ""}


def _is_vague_input(text: str | None) -> bool:
    if not text:
        return False
    cleaned = text.strip().lower().rstrip("?!.")
    return cleaned in GREETING_KEYWORDS


def _missing_fields(form: dict[str, Any]) -> list[str]:
    missing = []
    for field in REQUIRED_FIELDS:
        val = form.get(field)
        if not val or str(val).strip().lower() in ("pending", "null", "none", ""):
            missing.append(field)
    return missing


@router.post("/process", response_model=CopilotProcessResponse)
async def process_copilot(
    payload: CopilotProcessRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Complaint).where(Complaint.id == payload.complaint_id)
    )
    complaint = result.scalar_one_or_none()
    if not complaint:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Complaint not found.",
        )

    current_form = payload.current_form_state or {}
    raw_text = payload.raw_text
    user_prompt = payload.user_prompt

    input_text = raw_text or user_prompt or ""
    if _is_vague_input(input_text):
        return CopilotProcessResponse(
            updated_form_state=current_form,
            copilot_response="Please provide complaint details such as product name, batch number, complaint source, and a description of the issue. I need specific information to extract and process the complaint.",
        )

    try:
        initial_state = {
            "raw_text": raw_text,
            "user_prompt": user_prompt,
            "form_data": current_form,
            "extracted_entities": None,
            "edit_delta": None,
            "updated_fields": None,
            "severity": None,
            "suggested_next_action": None,
            "initial_risk_assessment": None,
            "copilot_response": None,
        }

        final_state = await agent_graph.ainvoke(initial_state)
    except Exception:
        return CopilotProcessResponse(
            updated_form_state=current_form,
            copilot_response="I encountered an error while processing your request. Please make sure your input contains clear complaint details like product name, batch number, and a description of the issue.",
        )

    merged_form = {**current_form}

    if final_state.get("extracted_entities"):
        merged_form.update(final_state["extracted_entities"])

    if final_state.get("edit_delta"):
        merged_form.update(final_state["edit_delta"])

    severity = final_state.get("severity") or complaint.severity
    next_action = final_state.get("suggested_next_action") or complaint.suggested_next_action
    risk = final_state.get("initial_risk_assessment") or complaint.initial_risk_assessment

    missing = _missing_fields(merged_form)
    response_parts = []
    if final_state.get("copilot_response"):
        response_parts.append(final_state["copilot_response"])
    if missing:
        field_names = {
            "product_name": "Product Name",
            "batch_number": "Batch / Lot Number",
            "complaint_description": "Complaint Description",
        }
        labels = [field_names.get(f, f.replace("_", " ").title()) for f in missing]
        response_parts.append(f"Missing required field{'s' if len(labels) > 1 else ''}: {', '.join(labels)}. Please provide these details.")
    copilot_response = " ".join(response_parts) if response_parts else None

    DATE_FIELDS = {"manufacturing_date", "expiry_date"}

    def coerce(key: str, value: Any) -> Any:
        if key in DATE_FIELDS and isinstance(value, str):
            parts = value.split("-")
            if len(parts) == 3:
                return date_type(int(parts[0]), int(parts[1]), int(parts[2]))
        return value

    changed = False
    for key, value in merged_form.items():
        if hasattr(complaint, key) and value is not None:
            value = coerce(key, value)
            if getattr(complaint, key) != value:
                setattr(complaint, key, value)
                changed = True
    if severity and complaint.severity != severity:
        complaint.severity = severity; changed = True
    if next_action and complaint.suggested_next_action != next_action:
        complaint.suggested_next_action = next_action; changed = True
    if risk and complaint.initial_risk_assessment != risk:
        complaint.initial_risk_assessment = risk; changed = True
    if (final_state.get("extracted_entities") or final_state.get("edit_delta")) and complaint.status == "PENDING_TRIAGE":
        complaint.status = "READY_TO_COMMIT"; changed = True

    HASH_FIELDS = {"customer_name", "complaint_source", "product_name", "batch_number", "affected_quantity", "manufacturing_date", "expiry_date"}
    if changed and HASH_FIELDS & set(merged_form.keys()):
        has_real_data = not (
            not complaint.product_name or complaint.product_name.strip().lower() == "pending"
            or not complaint.batch_number or complaint.batch_number.strip().lower() == "pending"
        )
        if has_real_data:
            new_hash = compute_uniqueness_hash(
                customer_name=complaint.customer_name,
                complaint_source=complaint.complaint_source,
                product_name=complaint.product_name,
                batch_number=complaint.batch_number,
                affected_quantity=complaint.affected_quantity,
                manufacturing_date=complaint.manufacturing_date,
                expiry_date=complaint.expiry_date,
            )
            dup = await db.execute(
                select(Complaint).where(
                    Complaint.uniqueness_hash == new_hash,
                    Complaint.id != complaint.id,
                )
            )
            if dup.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="A complaint with matching fields already exists.",
                )
            complaint.uniqueness_hash = new_hash

    if changed:
        await db.commit()

    return CopilotProcessResponse(
        updated_form_state=merged_form,
        severity=severity,
        suggested_next_action=next_action,
        initial_risk_assessment=risk,
        copilot_response=copilot_response,
        updated_fields=final_state.get("updated_fields") or (list((final_state.get("extracted_entities") or {}).keys()) if final_state.get("extracted_entities") else []),
    )
