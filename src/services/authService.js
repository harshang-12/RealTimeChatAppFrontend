import { api } from "@/lib/api";

export const authService = {
  async login(credentials) {
    const { data } = await api.post("/login", credentials);
    return data;
  },

  async register(payload) {
    const { data } = await api.post("/register", payload);
    return data;
  },

  async logout() {
    const { data } = await api.post("/logout", {});
    return data;
  },
};
