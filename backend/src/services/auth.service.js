const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const { AppError } = require("../errors/AppError");
const userRepository = require("../repositories/user.repository");

const BCRYPT_SALT_ROUNDS = 10;
const PUBLIC_REGISTRATION_ROLE = "USER";
const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

const getJwtConfig = () => {
  const secret = process.env.JWT_SECRET;
  const expiresIn = process.env.JWT_EXPIRES_IN;

  if (!secret || !expiresIn) {
    throw new Error("JWT configuration is missing");
  }

  return { secret, expiresIn };
};

const signAccessToken = (user) => {
  const { secret, expiresIn } = getJwtConfig();

  return jwt.sign(
    {
      id: user.id,
      role: user.role,
    },
    secret,
    { expiresIn }
  );
};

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

/**
 * Authenticates a user and returns a signed access token.
 *
 * Unknown email and incorrect password deliberately produce the same error.
 */
const loginUser = async ({ email, password }) => {
  const user = await userRepository.findByEmail(email);

  if (!user) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  const passwordMatches = await bcrypt.compare(password, user.password);

  if (!passwordMatches) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  return {
    token: signAccessToken(user),
    user,
  };
};

/**
 * Returns the current database record for an authenticated user.
 *
 * The id comes from the verified JWT payload; request input is never used.
 */
const getCurrentUser = async (userId) => {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};
