import api from "./api";

export const complaintService = {
  async create(data) {
    const response = await api.post("/complaints", data);
    return response.data;
  },

  async list(params = {}) {
    const response = await api.get("/complaints", { params });
    return response.data;
  },

  async getById(id) {
    const response = await api.get(`/complaints/${id}`);
    return response.data;
  },

  async update(id, data) {
    const response = await api.patch(`/complaints/${id}`, data);
    return response.data;
  },

  async remove(id) {
    await api.delete(`/complaints/${id}`);
  },

  async processOcr(complaintId, file) {
    const formData = new FormData();
    formData.append("file", file);
    const response = await api.post(`/ocr/process?complaint_id=${complaintId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  },
};
