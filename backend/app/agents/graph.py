from langgraph.graph import END, StateGraph

from app.agents.nodes import (
    copilot_edit_node,
    extract_entities_node,
    risk_assessment_node,
)
from app.agents.state import AgentState


def should_run_extract(state: dict) -> str:
    return "extract_entities" if state.get("raw_text") else "copilot_edit"


def build_graph() -> StateGraph:
    workflow = StateGraph(AgentState)

    workflow.add_node("extract_entities", extract_entities_node)
    workflow.add_node("copilot_edit", copilot_edit_node)
    workflow.add_node("risk_assessment", risk_assessment_node)

    workflow.set_conditional_entry_point(
        should_run_extract,
        {
            "extract_entities": "extract_entities",
            "copilot_edit": "copilot_edit",
        },
    )

    workflow.add_edge("extract_entities", "risk_assessment")
    workflow.add_edge("copilot_edit", "risk_assessment")
    workflow.add_edge("risk_assessment", END)

    return workflow.compile()


agent_graph = build_graph()
