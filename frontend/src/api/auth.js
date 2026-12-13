import api from "./axios";
import { getToken } from "../utils/tokenStorage";

/**
 * Thin wrappers around the backend auth endpoints
 * (backend/src/routes/auth.routes.js). Responses follow the API convention
 * { success, message, data }. Roles always come from the backend response;
 * the client never sends or invents a role.
 */

export const registerUser = async (email, password) => {
  const response = await api.post("/auth/register", { email, password });
  return response.data;
};

export const loginUser = async (email, password) => {
  const response = await api.post("/auth/login", { email, password });
  return response.data;
};

// In-flight dedupe: React StrictMode (and remounts) can trigger the session
// restore effect more than once for the same token — share one request.
let currentUserInFlight = null;
let currentUserToken = null;

export const fetchCurrentUser = () => {
  const token = getToken();

  if (!token) {
    return Promise.reject(new Error("No session token available"));
  }

  if (currentUserInFlight && currentUserToken === token) {
    return currentUserInFlight;
  }

  currentUserToken = token;
  currentUserInFlight = api
    .get("/auth/me")
    .then((response) => response.data.data.user)
    .finally(() => {
      currentUserInFlight = null;
      currentUserToken = null;
    });

  return currentUserInFlight;
};
