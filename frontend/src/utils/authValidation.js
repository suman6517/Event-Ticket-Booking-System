/**
 * Client-side validation mirroring the backend Joi schemas in
 * backend/src/routes/auth.routes.js. The backend remains authoritative;
 * these checks exist for instant, friendly feedback.
 */

export const validateEmail = (email) => {
  const value = email.trim();

  if (!value) {
    return "Email is required.";
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return "Please enter a valid email address.";
  }

  return "";
};

export const validateLoginPassword = (password) => {
  if (!password) {
    return "Password is required.";
  }

  return "";
};

export const validateRegisterPassword = (password) => {
  if (!password) {
    return "Password is required.";
  }

  if (password.length < 8) {
    return "Password must be at least 8 characters long.";
  }

  if (password.length > 72) {
    return "Password must be at most 72 characters long.";
  }

  if (!(/[A-Za-z]/.test(password) && /\d/.test(password))) {
    return "Password must contain at least one letter and one digit.";
  }

  return "";
};
