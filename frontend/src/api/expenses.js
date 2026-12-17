import api from "./client";

export const expensesApi = {
  create: (data) => api.post("/expenses", data).then((response) => response.data),
  list: (params) => api.get("/expenses", { params }).then((response) => response.data),
  get: (id) => api.get(`/expenses/${id}`).then((response) => response.data),
  update: (id, data) => api.put(`/expenses/${id}`, data).then((response) => response.data),
  delete: (id) => api.delete(`/expenses/${id}`),
  analytics: (params) => api.get("/expenses/analytics", { params }).then((response) => response.data),
  monthly: (params) => api.get("/expenses/analytics/monthly", { params }).then((response) => response.data),
  categories: (params) => api.get("/expenses/analytics/categories", { params }).then((response) => response.data),
};
