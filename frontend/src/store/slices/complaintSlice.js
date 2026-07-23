import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { complaintService } from "../../services/complaintService";

export const createComplaint = createAsyncThunk(
  "complaint/create",
  async (data, { rejectWithValue }) => {
    try {
      return await complaintService.create(data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((d) => d.msg || String(d)).join("; ")
        : detail || "Failed to create complaint.";
      return rejectWithValue(msg);
    }
  }
);

export const updateComplaint = createAsyncThunk(
  "complaint/update",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      return await complaintService.update(id, data);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((d) => d.msg || String(d)).join("; ")
        : detail || "Failed to update complaint.";
      return rejectWithValue(msg);
    }
  }
);

export const listComplaints = createAsyncThunk(
  "complaint/list",
  async (params, { rejectWithValue }) => {
    try {
      return await complaintService.list(params);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = Array.isArray(detail)
        ? detail.map((d) => d.msg || String(d)).join("; ")
        : detail || "Failed to fetch complaints.";
      return rejectWithValue(msg);
    }
  }
);

const initialState = {
  currentId: null,
  form: {
    complaintSource: "",
    customerName: "",
    productName: "",
    productStrength: "",
    batchNumber: "",
    affectedQuantity: "",
    manufacturingDate: "",
    expiryDate: "",
    originatingSiteBlock: "",
    impactedNpm: "",
    complaintCategory: "",
    complaintDescription: "",
  },
  severity: null,
  suggestedNextAction: null,
  initialRiskAssessment: null,
  status: "PENDING_TRIAGE",
  items: [],
  total: 0,
  page: 1,
  pageSize: 20,
  loading: false,
  saving: false,
  error: null,
};

const complaintSlice = createSlice({
  name: "complaint",
  initialState,
  reducers: {
    setFormField(state, action) {
      const { field, value } = action.payload;
      state.form[field] = value;
    },
    resetForm(state) {
      state.form = initialState.form;
      state.currentId = null;
      state.severity = null;
      state.suggestedNextAction = null;
      state.initialRiskAssessment = null;
      state.status = "PENDING_TRIAGE";
      state.error = null;
    },
    setCurrentComplaint(state, action) {
      const c = action.payload;
      if (!c) return;
      state.currentId = c.id;
      state.form = {
        complaintSource: c.complaint_source || "",
        customerName: c.customer_name || "",
        productName: c.product_name || "",
        productStrength: c.product_strength || "",
        batchNumber: c.batch_number || "",
        affectedQuantity: c.affected_quantity || "",
        manufacturingDate: c.manufacturing_date || "",
        expiryDate: c.expiry_date || "",
        originatingSiteBlock: c.originating_site_block || "",
        impactedNpm: c.impacted_npm || "",
        complaintCategory: c.complaint_category || "",
        complaintDescription: c.complaint_description || "",
      };
      state.severity = c.severity || null;
      state.suggestedNextAction = c.suggested_next_action || null;
      state.initialRiskAssessment = c.initial_risk_assessment || null;
      state.status = c.status || "PENDING_TRIAGE";
    },
    clearError(state) {
      state.error = null;
    },
    setRiskAssessment(state, action) {
      state.severity = action.payload.severity ?? null;
      state.suggestedNextAction = action.payload.suggested_next_action ?? null;
      state.initialRiskAssessment = action.payload.initial_risk_assessment ?? null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createComplaint.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createComplaint.fulfilled, (state, action) => {
        state.saving = false;
        state.currentId = action.payload.id;
        state.severity = action.payload.severity;
        state.suggestedNextAction = action.payload.suggested_next_action;
        state.initialRiskAssessment = action.payload.initial_risk_assessment;
        state.status = action.payload.status;
      })
      .addCase(createComplaint.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });

    builder
      .addCase(updateComplaint.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateComplaint.fulfilled, (state, action) => {
        state.saving = false;
        state.severity = action.payload.severity;
        state.suggestedNextAction = action.payload.suggested_next_action;
        state.initialRiskAssessment = action.payload.initial_risk_assessment;
        state.status = action.payload.status;
      })
      .addCase(updateComplaint.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });

    builder
      .addCase(listComplaints.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(listComplaints.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.items;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pageSize = action.payload.page_size;
      })
      .addCase(listComplaints.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setFormField, resetForm, setCurrentComplaint, clearError, setRiskAssessment } =
  complaintSlice.actions;
export default complaintSlice.reducer;
