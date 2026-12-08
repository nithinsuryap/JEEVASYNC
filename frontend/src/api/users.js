import api from "./client";

export const usersApi = {
  updateMe: (body) => api.put("/users/me", body).then((r) => r.data),
  changePassword: (body) => api.put("/users/me/password", body),
  deleteAccount: (password) => api.delete("/users/me", { data: { password } }),
};
