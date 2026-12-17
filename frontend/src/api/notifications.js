import api from "./client";

export const notificationsApi = {
  async list(unreadOnly = false) {
    const response = await api.get("/notifications", { params: { unreadOnly } });
    return response.data;
  },
  async unreadCount() {
    const response = await api.get("/notifications/unread-count");
    return response.data.count;
  },
  async markRead(id) {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data;
  },
  async markAllRead() {
    await api.patch("/notifications/read-all");
  },
};
