/**
 * RED-stage tests for the Sequelize database connection.
 *
 * Expected module contract (to be implemented in the GREEN stage):
 *   backend/src/config/database.js
 *     - sequelize                    -> default Sequelize instance built from DB_* env vars
 *     - createSequelize(overrides)   -> factory that allows isolated connections in tests
 *     - connectToDatabase(instance)  -> authenticates and resolves with the given instance
 *
 * These tests talk to the real MySQL container (incubyte-mysql, host port 3307),
 * so `docker compose up -d` must be running before the GREEN stage.
 */

require("dotenv").config({ quiet: true });

const REQUIRED_ENV_VARS = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD"];

const missingEnvVars = REQUIRED_ENV_VARS.filter((name) => !process.env[name]);

if (missingEnvVars.length > 0) {
  throw new Error(
    `Missing database environment variables: ${missingEnvVars.join(", ")}. ` +
      "Create backend/.env (see backend/.env.example) before running these tests."
  );
}

const {
  sequelize,
  createSequelize,
  connectToDatabase,
} = require("../src/config/database");

describe("Sequelize database connection", () => {
  const openedConnections = [];

  const openConnection = (overrides) => {
    const connection = createSequelize(overrides);
    openedConnections.push(connection);
    return connection;
  };

  afterEach(async () => {
    await Promise.all(openedConnections.map((connection) => connection.close()));
    openedConnections.length = 0;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it("should authenticate successfully with the configured MySQL database", async () => {
    expect(sequelize.getDialect()).toBe("mysql");
    expect(sequelize.config.host).toBe(process.env.DB_HOST);
    expect(Number(sequelize.config.port)).toBe(Number(process.env.DB_PORT));
    expect(sequelize.config.database).toBe(process.env.DB_NAME);

    await expect(connectToDatabase()).resolves.toBe(sequelize);
  });

  it("should reject authentication when invalid database credentials are provided", async () => {
    const connectionWithBadCredentials = openConnection({
      password: "invalid-password-used-only-for-tests",
      // Local Docker MySQL uses caching_sha2_password without TLS.
      // Allows the handshake to finish so MySQL can reject the credentials,
      // instead of mysql2 failing earlier with PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED.
      dialectOptions: {
        allowPublicKeyRetrieval: true,
      },
    });

    await expect(connectionWithBadCredentials.authenticate()).rejects.toMatchObject({
      name: "SequelizeAccessDeniedError",
    });
  });

  it("should surface a connection error to the caller when the database is unreachable", async () => {
    const unreachableConnection = openConnection({
      host: "127.0.0.1",
      port: 1,
      connectTimeout: 2000,
    });

    await expect(connectToDatabase(unreachableConnection)).rejects.toMatchObject({
      name: "SequelizeConnectionRefusedError",
    });
  });
});
