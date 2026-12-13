const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");
const { Event } = require("./Event");
const { User } = require("./User");

const BOOKING_STATUS = Object.freeze({
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
});
const BOOKING_STATUSES = Object.values(BOOKING_STATUS);

const Booking = sequelize.define(
  "Booking",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    eventId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    tickets: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isPositiveInteger(value) {
          const tickets = Number(value);

          if (!Number.isInteger(tickets) || tickets <= 0) {
            throw new Error("tickets must be a positive integer");
          }
        },
      },
    },
    totalPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isPositive(value) {
          const price = Number(value);

          if (!Number.isFinite(price) || price <= 0) {
            throw new Error("totalPrice must be a positive number");
          }
        },
      },
    },
    bookedAt: {
      type: DataTypes.DATE(3),
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    status: {
      type: DataTypes.ENUM(...BOOKING_STATUSES),
      allowNull: false,
      defaultValue: BOOKING_STATUS.CONFIRMED,
      validate: {
        isIn: [BOOKING_STATUSES],
      },
    },
  },
  {
    tableName: "bookings",
    timestamps: false,
  }
);

/**
 * Associations live with the Booking model so they are initialized exactly
 * once when the model module is loaded. User and Event do not import Booking,
 * so this does not create a circular dependency.
 *
 * Database-level constraints are disabled because the configured MySQL user
 * does not have REFERENCES permission. Application-level checks therefore
 * replace database-level foreign-key enforcement.
 */
User.hasMany(Booking, {
  foreignKey: "userId",
  as: "bookings",
  constraints: false,
});
Event.hasMany(Booking, {
  foreignKey: "eventId",
  as: "bookings",
  constraints: false,
});
Booking.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
  constraints: false,
});
Booking.belongsTo(Event, {
  foreignKey: "eventId",
  as: "event",
  constraints: false,
});

module.exports = {
  Booking,
  BOOKING_STATUS,
};
