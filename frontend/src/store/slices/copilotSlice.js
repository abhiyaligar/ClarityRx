import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { copilotService } from "../../services/copilotService";
import { setFormField, setRiskAssessment } from "./complaintSlice";

const SNAKE_TO_CAMEL = {
  complaint_source: "complaintSource",
  customer_name: "customerName",
  product_name: "productName",
  product_strength: "productStrength",
  batch_number: "batchNumber",
  affected_quantity: "affectedQuantity",
  manufacturing_date: "manufacturingDate",
  expiry_date: "expiryDate",
  originating_site_block: "originatingSiteBlock",
  impacted_npm: "impactedNpm",
  complaint_category: "complaintCategory",
  complaint_description: "complaintDescription",
};

const CAMEL_TO_SNAKE = Object.fromEntries(
  Object.entries(SNAKE_TO_CAMEL).map(([k, v]) => [v, k])
);

function mapKeys(obj, mapping) {
  const result = {};
  for (const [key, value] of Object.entries(obj)) {
    const mapped = mapping[key];
    if (mapped) {
      result[mapped] = value;
    }
  }
  return result;
}

let messageIdCounter = 0;

export const processCopilot = createAsyncThunk(
  "copilot/process",
  async ({ complaint_id, raw_text, user_prompt, current_form_state }, { dispatch, rejectWithValue }) => {
    try {
      const snakeForm = mapKeys(current_form_state, CAMEL_TO_SNAKE);
      const data = await copilotService.process({
        complaint_id,
        raw_text,
        user_prompt,
        current_form_state: snakeForm,
      });
      const camelForm = mapKeys(data.updated_form_state, SNAKE_TO_CAMEL);
      for (const [field, value] of Object.entries(camelForm)) {
        dispatch(setFormField({ field, value }));
      }
      if (data.severity || data.suggested_next_action || data.initial_risk_assessment) {
        dispatch(
          setRiskAssessment({
            severity: data.severity,
            suggested_next_action: data.suggested_next_action,
            initial_risk_assessment: data.initial_risk_assessment,
          })
        );
      }
      return {
        severity: data.severity,
        suggested_next_action: data.suggested_next_action,
        initial_risk_assessment: data.initial_risk_assessment,
        copilot_response: data.copilot_response,
        updated_fields: data.updated_fields,
      };
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((d) => d.msg || String(d)).join("; ")
        : detail || "Copilot processing failed.";
      return rejectWithValue(msg);
    }
  }
);

const initialState = {
  messages: [
    {
      id: 0,
      role: "assistant",
      content: "Ready to process new complaints. Paste raw complaint text or upload a PDF, or send an edit instruction after the form is populated.",
      timestamp: Date.now(),
    },
  ],
  processing: false,
  error: null,
};

const copilotSlice = createSlice({
  name: "copilot",
  initialState,
  reducers: {
    addUserMessage(state, action) {
      messageIdCounter += 1;
      state.messages.push({
        id: messageIdCounter,
        role: "user",
        content: action.payload,
        timestamp: Date.now(),
      });
    },
    addAssistantMessage(state, action) {
      messageIdCounter += 1;
      state.messages.push({
        id: messageIdCounter,
        role: "assistant",
        content: action.payload,
        timestamp: Date.now(),
      });
    },
    clearCopilotError(state) {
      state.error = null;
    },
    resetCopilot() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(processCopilot.pending, (state) => {
        state.processing = true;
        state.error = null;
      })
      .addCase(processCopilot.fulfilled, (state, action) => {
        state.processing = false;
        messageIdCounter += 1;
        const { copilot_response, updated_fields } = action.payload;
        const fallback = updated_fields?.length
          ? `Updated fields: ${updated_fields.join(", ")}. Form populated successfully.`
          : "Complaint processed successfully.";
        state.messages.push({
          id: messageIdCounter,
          role: "assistant",
          content: copilot_response || fallback,
          timestamp: Date.now(),
        });
      })
      .addCase(processCopilot.rejected, (state, action) => {
        state.processing = false;
        state.error = action.payload;
        messageIdCounter += 1;
        state.messages.push({
          id: messageIdCounter,
          role: "assistant",
          content: `Error: ${action.payload}`,
          timestamp: Date.now(),
        });
      });
  },
});

export const { addUserMessage, addAssistantMessage, clearCopilotError, resetCopilot } = copilotSlice.actions;
export default copilotSlice.reducer;
