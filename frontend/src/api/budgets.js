import api from "./client";

export const budgetsApi = {
  create: (data) => api.post("/budgets", data).then((response) => response.data),
  list: () => api.get("/budgets").then((response) => response.data),
  current: (params) => api.get("/budgets/current", { params }).then((response) => response.data),
  update: (id, data) => api.put(`/budgets/${id}`, data).then((response) => response.data),
  delete: (id) => api.delete(`/budgets/${id}`),
};
