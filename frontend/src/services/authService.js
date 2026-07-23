import api from "./api";

export const authService = {
  async signup(fullName, email, password) {
    const response = await api.post("/auth/signup", {
      full_name: fullName,
      email,
      password,
    });
    return response.data;
  },

  async login(email, password) {
    const response = await api.post("/auth/login", { email, password });
    return response.data;
  },

  async getMe() {
    const response = await api.get("/auth/me");
    return response.data;
  },

  logout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
  },
};
