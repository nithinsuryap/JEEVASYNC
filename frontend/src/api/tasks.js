import api from "./client";

export const tasksApi = {
  async create(task) {
    const response = await api.post("/tasks", task);
    return response.data;
  },

  async list(filters = {}) {
    const response = await api.get("/tasks", { params: filters });
    return response.data;
  },

  async get(id) {
    const response = await api.get(`/tasks/${id}`);
    return response.data;
  },

  async update(id, task) {
    const response = await api.put(`/tasks/${id}`, task);
    return response.data;
  },

  async delete(id) {
    const response = await api.delete(`/tasks/${id}`);
    return response.data;
  },

  async updateStatus(id, status) {
    const response = await api.patch(`/tasks/${id}/status`, { status });
    return response.data;
  },

  async stats() {
    const response = await api.get("/tasks/stats");
    return response.data;
  },
};
