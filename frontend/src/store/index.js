import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./slices/authSlice";
import complaintReducer from "./slices/complaintSlice";
import copilotReducer from "./slices/copilotSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    complaint: complaintReducer,
    copilot: copilotReducer,
  },
});

export default store;
