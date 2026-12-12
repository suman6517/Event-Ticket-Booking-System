const { Sequelize } = require("sequelize");

require("dotenv").config({ quiet: true });

const DEFAULT_DIALECT = "mysql";
const DEFAULT_PORT = 3306;

/**
 * Creates a Sequelize instance from the DB_* environment variables,
 * allowing individual options to be overridden (mainly for tests).
 */
const createSequelize = (overrides = {}) => {
  const config = {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ?? DEFAULT_PORT,
    database: process.env.DB_NAME,
    username: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    dialect: DEFAULT_DIALECT,
    logging: false,
    ...overrides,
  };

  return new Sequelize({
    ...config,
    port: Number(config.port),
  });
};

const sequelize = createSequelize();

/**
 * Authenticates the given Sequelize instance (or the default one).
 * Connection failures are propagated as rejected promises so callers
 * can decide how to handle them. Passwords are never logged here.
 */
const connectToDatabase = async (instance = sequelize) => {
  await instance.authenticate();
  return instance;
};

module.exports = {
  sequelize,
  createSequelize,
  connectToDatabase,
};
