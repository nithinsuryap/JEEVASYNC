import api from "./client";

export const searchApi = {
  search: (query, { signal } = {}) =>
    api.get("/search", {
      params: { q: query },
      signal,
    }).then((response) => response.data),
};
