/**
 * Test-only database helper.
 *
 * Safety contract:
 * - Require this module before any Sequelize model or DDL-performing module.
 * - Point DB_NAME at DB_TEST_NAME before config/database is loaded.
 * - Refuse to export a Sequelize instance unless the resolved database name
 *   ends with "_test".
 *
 * This helper never forces syncs, drops databases/tables, or truncates.
 */

require("dotenv").config({ quiet: true });

const TEST_DB_SUFFIX = "_test";

const assertTestDatabaseName = (name) => {
  if (typeof name !== "string" || !name.endsWith(TEST_DB_SUFFIX)) {
    throw new Error(
      `Refusing to run database integration tests: database name "${name ?? ""}" must end with "${TEST_DB_SUFFIX}".`
    );
  }

  return name;
};

// Set DB_NAME before requiring config/database so dotenv does not override it.
const testDatabaseName = assertTestDatabaseName(process.env.DB_TEST_NAME);
process.env.DB_NAME = testDatabaseName;

const { sequelize } = require("../../src/config/database");

// Guard the actual connection target as well as the environment variable.
assertTestDatabaseName(sequelize.config.database);

module.exports = {
  sequelize,
  assertTestDatabaseName,
  testDatabaseName,
};
