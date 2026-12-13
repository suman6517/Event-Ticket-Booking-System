import axios from "axios";

import { clearSession, getToken } from "../utils/tokenStorage";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5001/api",
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the JWT (if any) read fresh from storage on every request, so the
// interceptor never holds a stale token closure. Backend auth matches
// backend/src/middleware/authenticate.js: Authorization: Bearer <token>.
api.interceptors.request.use((config) => {
  const token = getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// A 401 means the stored session is no longer valid: clear it and send the
// user to login (unless already there, e.g. a failed login attempt).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      window.location.pathname !== "/login"
    ) {
      clearSession();
      window.location.href = "/login";
    }

    return Promise.reject(error);
  },
);

export default api;
