import axios from "axios";
import { tokenStore } from "../lib/tokenStore";

// Dispatched when the server says our session is no longer valid (expired or deleted account).
export const UNAUTHORIZED_EVENT = "jeevasync:unauthorized";

// One central Axios instance. Every API call in the app goes through this.
// The base URL comes from VITE_API_BASE_URL in the project's .env file.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1",
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

const isAuthCall = (url = "") => url.startsWith("/auth/");

// Attach the JWT to every request except sign-in / registration.
api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token && !isAuthCall(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If a logged-in request comes back 401, the session is over: clear it and tell the app.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    if (status === 401 && !isAuthCall(error.config?.url) && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  }
);

export default api;
