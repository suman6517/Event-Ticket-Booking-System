const bcrypt = require("bcrypt");

const { AppError } = require("../errors/AppError");
const userRepository = require("../repositories/user.repository");

const BCRYPT_SALT_ROUNDS = 10;
const PUBLIC_REGISTRATION_ROLE = "USER";

/**
 * Registers a public user.
 *
 * The role is chosen here and never taken from request input, so a public
 * caller cannot create an ADMIN account.
 */
const registerUser = async ({ email, password }) => {
  const existingUser = await userRepository.findByEmail(email);

  if (existingUser) {
    throw new AppError("Email is already registered", 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  return userRepository.createUser({
    email,
    password: passwordHash,
    role: PUBLIC_REGISTRATION_ROLE,
  });
};

module.exports = {
  registerUser,
};
