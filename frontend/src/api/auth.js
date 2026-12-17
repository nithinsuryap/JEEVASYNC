import api from "./client";

export const authApi = {
  register: (body) => api.post("/auth/register", body).then((r) => r.data),
  login: (body) => api.post("/auth/login", body).then((r) => r.data),
  requestPasswordReset: (body) => api.post("/auth/forgot-password", body).then((r) => r.data),
  resetPassword: (body) => api.post("/auth/reset-password", body).then((r) => r.data),
  me: () => api.get("/users/me").then((r) => r.data),
};
