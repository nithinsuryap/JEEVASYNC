import axios from "axios";

// One central Axios instance. Every API call in the app goes through this.
// The base URL comes from VITE_API_BASE_URL in the project's .env file.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1",
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
});

// Phase 2 will add: attach the JWT to every request, and redirect to login on 401.

export default api;
