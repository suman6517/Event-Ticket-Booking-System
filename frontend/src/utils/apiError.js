/**
 * Extracts a friendly, user-facing message from an Axios/API error.
 * Backend errors use { success: false, message } — surface that message
 * (e.g. "Invalid email or password", "Email is already registered").
 * Network failures (no response) get a connection-specific fallback.
 */
export const getApiErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  const serverMessage = error?.response?.data?.message;

  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage;
  }

  if (error?.request && !error?.response) {
    return "Cannot reach the server. Please check your connection and try again.";
  }

  return fallback;
};
