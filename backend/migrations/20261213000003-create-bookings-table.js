"use strict";

/**
 * Creates the bookings table.
 *
 * Mirrors backend/src/models/Booking.js:
 *   id INTEGER auto-increment PK, userId/eventId INTEGER NOT NULL,
 *   tickets INTEGER NOT NULL, totalPrice DECIMAL(10,2) NOT NULL,
 *   bookedAt DATETIME(3) NOT NULL (model default is application-side),
 *   status ENUM('confirmed','cancelled') NOT NULL DEFAULT 'confirmed'
 * Timestamps are disabled in the model, so no createdAt/updatedAt columns.
 *
 * Foreign keys use RESTRICT deletion: a booking is historical record
 * (user, event, ticket count, price snapshot, status), so deleting a user
 * or event that has bookings is rejected instead of cascading away or
 * orphaning booking history. Updates to a referenced id cascade.
 *
 * Note: this differs from the Sequelize associations in Booking.js, which
 * currently use constraints:false because the test-database user lacked
 * the REFERENCES privilege. The migration is the production schema source
 * of truth; the model associations should have constraints re-enabled
 * (with onDelete RESTRICT) once the database user has REFERENCES.
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("bookings", {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
        onDelete: "RESTRICT",
        onUpdate: "CASCADE",
      },
      eventId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: "events",
          key: "id",
        },
        onDelete: "RESTRICT",
        onUpdate: "CASCADE",
      },
      tickets: {
        type: Sequelize.INTEGER,
        allowNull: false,
      },
      totalPrice: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: false,
      },
      bookedAt: {
        type: Sequelize.DATE(3),
        allowNull: false,
        defaultValue: Sequelize.NOW,
      },
      status: {
        type: Sequelize.ENUM("confirmed", "cancelled"),
        allowNull: false,
        defaultValue: "confirmed",
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable("bookings");
  },
};
