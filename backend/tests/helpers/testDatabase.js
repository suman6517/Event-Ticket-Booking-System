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
 *
 * Fresh-environment setup (one-time, per database server):
 * - The bookings foreign keys (ON DELETE RESTRICT) exist only if the schema
 *   was created by the migrations (npm run db:migrate:test) or by a model
 *   sync() with constraints enabled. Either path requires the application
 *   MySQL user to hold REFERENCES on the test database (plus DROP there if
 *   migration rollback will be exercised), e.g.:
 *     GRANT REFERENCES, DROP ON `event_booking_test`.* TO '<app-user>'@'%';
 * - Prepared-with-migrations is preferred: it is the production schema.
 *   Suites still call sync() as a no-op safety net for unprepared local DBs,
 *   but FK-dependent behavior (e.g. event-deletion 409) requires the
 *   migrated schema or a sync with constraints enabled.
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
