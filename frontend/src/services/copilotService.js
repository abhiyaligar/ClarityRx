import api from "./api";

export const copilotService = {
  async process(payload) {
    const response = await api.post("/copilot/process", payload);
    return response.data;
  },
};
