
import api from "./client";

export const documentsApi = {
  async list() {
    const response = await api.get("/documents");
    return response.data;
  },

  async upload(file) {
    const formData = new FormData();
    formData.append("file", file);

    const response = await api.post("/documents", formData, {
      headers: {
        "Content-Type": undefined,
      },
      timeout: 60000,
    });

    return response.data;
  },

  async download(id) {
    const response = await api.get(`/documents/${id}/download`, {
      responseType: "blob",
      timeout: 60000,
    });

    return response.data;
  },

  async extract(id) {
    const response = await api.get(`/documents/${id}/extract`, {
      timeout: 60000,
    });
    return response.data;
  },

  async delete(id) {
    const response = await api.delete(`/documents/${id}`);
    return response.data;
  },
};