"use strict";

/**
 * Minimal migration runner built on the existing Sequelize dependency.
 *
 * Why not sequelize-cli/umzug: neither is installed, and adding a CLI
 * dependency for three create-table migrations is unnecessary. This runner
 * follows the same conventions (timestamp-prefixed files in migrations/,
 * up/down(queryInterface, Sequelize), SequelizeMeta tracking table) so the
 * project can adopt sequelize-cli or umzug later without rewriting
 * migrations or losing migration history.
 *
 * Commands:
 *   node scripts/migrate.js migrate     apply all pending migrations
 *   node scripts/migrate.js status      list applied/pending migrations
 *   node scripts/migrate.js undo        roll back the most recent migration
 *   node scripts/migrate.js undo:all    roll back every applied migration
 *
 * The target database is whatever DB_NAME resolves to (backend/.env, or a
 * shell override such as DB_NAME=event_booking_test). The database name,
 * host and port are printed before running; credentials are never printed.
 *
 * MySQL note: DDL statements cause implicit commits, so wrapping a
 * migration in a transaction cannot make DDL atomic. Each current
 * migration is a single CREATE TABLE, and the SequelizeMeta row is
 * recorded only after the migration succeeds.
 */

const fs = require("fs");
const path = require("path");
const { DataTypes, Sequelize } = require("sequelize");

const { createSequelize } = require("../src/config/database");

const MIGRATIONS_DIR = path.join(__dirname, "..", "migrations");
const META_TABLE = "SequelizeMeta";

const loadMigrationNames = () =>
  fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".js"))
    .sort();

const loadMigration = (name) => require(path.join(MIGRATIONS_DIR, name));

const ensureMetaTable = async (queryInterface) => {
  const tables = await queryInterface.showAllTables();

  if (!tables.includes(META_TABLE)) {
    await queryInterface.createTable(META_TABLE, {
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
        primaryKey: true,
      },
    });
  }
};

const getAppliedMigrations = async (sequelize) => {
  const [rows] = await sequelize.query(
    `SELECT name FROM ${META_TABLE} ORDER BY name ASC`
  );

  return rows.map((row) => row.name);
};

const printStatus = (all, applied) => {
  for (const name of all) {
    console.log(`${applied.includes(name) ? "up" : "down"} ${name}`);
  }
};

const runMigrate = async (sequelize, queryInterface) => {
  await ensureMetaTable(queryInterface);
  const all = loadMigrationNames();
  const applied = await getAppliedMigrations(sequelize);
  const pending = all.filter((name) => !applied.includes(name));

  if (pending.length === 0) {
    console.log("No pending migrations.");
    return;
  }

  for (const name of pending) {
    const migration = loadMigration(name);
    console.log(`Migrating: ${name}`);
    await migration.up(queryInterface, Sequelize);
    await queryInterface.bulkInsert(META_TABLE, [{ name }]);
    console.log(`Migrated: ${name}`);
  }
};

const runUndo = async (sequelize, queryInterface) => {
  const applied = await getAppliedMigrations(sequelize);

  if (applied.length === 0) {
    console.log("No applied migrations to roll back.");
    return;
  }

  const name = applied[applied.length - 1];
  const migration = loadMigration(name);
  console.log(`Rolling back: ${name}`);
  await migration.down(queryInterface, Sequelize);
  await queryInterface.bulkDelete(META_TABLE, { name });
  console.log(`Rolled back: ${name}`);
};

const runUndoAll = async (sequelize, queryInterface) => {
  await ensureMetaTable(queryInterface);
  let applied = await getAppliedMigrations(sequelize);

  while (applied.length > 0) {
    await runUndo(sequelize, queryInterface);
    applied = await getAppliedMigrations(sequelize);
  }
};

const main = async () => {
  const command = process.argv[2] || "migrate";
  const sequelize = createSequelize();
  const { database, host, port } = sequelize.config;

  if (!database) {
    throw new Error("DB_NAME is not set; refusing to run migrations.");
  }

  console.log(`Database: ${database} (host=${host}, port=${port})`);

  try {
    await sequelize.authenticate();
    const queryInterface = sequelize.getQueryInterface();

    switch (command) {
      case "migrate":
        await runMigrate(sequelize, queryInterface);
        break;
      case "status": {
        await ensureMetaTable(queryInterface);
        printStatus(loadMigrationNames(), await getAppliedMigrations(sequelize));
        break;
      }
      case "undo":
        await ensureMetaTable(queryInterface);
        await runUndo(sequelize, queryInterface);
        break;
      case "undo:all":
        await runUndoAll(sequelize, queryInterface);
        break;
      default:
        console.error(
          "Usage: node scripts/migrate.js <migrate|status|undo|undo:all>"
        );
        process.exitCode = 1;
    }
  } finally {
    await sequelize.close();
  }
};

main().catch((error) => {
  console.error(`Migration failed: ${error.message}`);
  process.exit(1);
});
