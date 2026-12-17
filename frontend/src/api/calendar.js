import api from "./client";

export const calendarApi = {
  async events(start, end) {
    const response = await api.get("/calendar/events", { params: { start, end } });
    return response.data;
  },
};
