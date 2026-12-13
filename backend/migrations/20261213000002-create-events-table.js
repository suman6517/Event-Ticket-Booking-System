"use strict";

/**
 * Creates the events table.
 *
 * Mirrors backend/src/models/Event.js:
 *   id INTEGER auto-increment PK, eventCode VARCHAR(255) NOT NULL UNIQUE,
 *   name/venue/category VARCHAR(255) NOT NULL, dateTime DATETIME NOT NULL,
 *   ticketPrice DECIMAL(10,2) NOT NULL, availableSeats INTEGER NOT NULL
 * Timestamps are disabled in the model, so no createdAt/updatedAt columns.
 * Note: availableSeats is a plain INTEGER at the database level; the
 * sold-out state (0) is legitimate after bookings reduce availability.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("events", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      eventCode: {
        type: Sequelize.STRING(255),
        allowNull: false,
        unique: true,
      },
      name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      venue: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      category: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      dateTime: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      ticketPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      availableSeats: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("events");
  },
};
