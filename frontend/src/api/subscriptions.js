import api from "./client";

export const subscriptionsApi = {
  create: (data) => api.post("/subscriptions", data).then((response) => response.data),
  list: (params) => api.get("/subscriptions", { params }).then((response) => response.data),
  get: (id) => api.get(`/subscriptions/${id}`).then((response) => response.data),
  update: (id, data) => api.put(`/subscriptions/${id}`, data).then((response) => response.data),
  delete: (id) => api.delete(`/subscriptions/${id}`),
  updateStatus: (id, status) => api.patch(`/subscriptions/${id}/status`, { status }).then((response) => response.data),
  upcoming: (days = 30) => api.get("/subscriptions/upcoming", { params: { days } }).then((response) => response.data),
  stats: () => api.get("/subscriptions/stats").then((response) => response.data),
};
