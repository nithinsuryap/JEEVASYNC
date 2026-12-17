import api from "./client";

export const remindersApi = {
  async create(reminder) {
    const response = await api.post("/reminders", reminder);
    return response.data;
  },
  async list(filters = {}) {
    const response = await api.get("/reminders", { params: filters });
    return response.data;
  },
  async get(id) {
    const response = await api.get(`/reminders/${id}`);
    return response.data;
  },
  async update(id, reminder) {
    const response = await api.put(`/reminders/${id}`, reminder);
    return response.data;
  },
  async delete(id) {
    const response = await api.delete(`/reminders/${id}`);
    return response.data;
  },
  async complete(id) {
    const response = await api.patch(`/reminders/${id}/complete`);
    return response.data;
  },
  async dismiss(id) {
    const response = await api.patch(`/reminders/${id}/dismiss`);
    return response.data;
  },
  async upcoming() {
    const response = await api.get("/reminders/upcoming");
    return response.data;
  },
  async overdue() {
    const response = await api.get("/reminders/overdue");
    return response.data;
  },
  async stats() {
    const response = await api.get("/reminders/stats");
    return response.data;
  },
};
