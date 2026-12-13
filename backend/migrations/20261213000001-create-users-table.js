"use strict";

/**
 * Creates the users table.
 *
 * Mirrors backend/src/models/User.js:
 *   id INTEGER auto-increment PK, email VARCHAR(255) NOT NULL UNIQUE,
 *   password VARCHAR(255) NOT NULL,
 *   role ENUM('USER','ADMIN') NOT NULL DEFAULT 'USER'
 * Timestamps are disabled in the model, so no createdAt/updatedAt columns.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("users", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      email: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      password: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      role: {
        type: Sequelize.ENUM("USER", "ADMIN"),
        allowNull: false,
        defaultValue: "USER",
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("users");
  },
};
