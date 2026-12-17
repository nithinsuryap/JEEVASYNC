import api from "./client";

export const assistantApi = {
  async listConversations() {
    const response = await api.get("/assistant/conversations");
    return response.data;
  },
  async createConversation() {
    const response = await api.post("/assistant/conversations");
    return response.data;
  },
  async listMessages(conversationId) {
    const response = await api.get(`/assistant/conversations/${conversationId}/messages`);
    return response.data;
  },
  async send(conversationId, message) {
    // The backend can make six sequential provider calls, each with a 60-second timeout.
    const response = await api.post(
      `/assistant/conversations/${conversationId}/messages`,
      { message },
      { timeout: 370000 }
    );
    return response.data;
  },
  async confirm(conversationId, confirmed) {
    const response = await api.post(`/assistant/conversations/${conversationId}/confirm`, { confirmed });
    return response.data;
  },
  async deleteConversation(conversationId) {
    await api.delete(`/assistant/conversations/${conversationId}`);
  },
};
