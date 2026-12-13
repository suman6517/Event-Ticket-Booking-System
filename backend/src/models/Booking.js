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
 * Foreign keys mirror the production migrations (authoritative schema;
 * see backend/migrations/20261213000003-create-bookings-table.js):
 * ON DELETE RESTRICT preserves booking history instead of letting a
 * parent deletion cascade away or orphan bookings, and ON UPDATE CASCADE
 * follows referenced id changes. Creating these constraints via sync()
 * (test fallback only) requires the connecting MySQL user to hold the
 * REFERENCES privilege on the referenced tables.
 */
const bookingAssociationOptions = {
  onDelete: "RESTRICT",
  onUpdate: "CASCADE",
};

User.hasMany(Booking, {
  foreignKey: "userId",
  as: "bookings",
  ...bookingAssociationOptions,
});
Event.hasMany(Booking, {
  foreignKey: "eventId",
  as: "bookings",
  ...bookingAssociationOptions,
});
Booking.belongsTo(User, {
  foreignKey: "userId",
  as: "user",
  ...bookingAssociationOptions,
});
Booking.belongsTo(Event, {
  foreignKey: "eventId",
  as: "event",
  ...bookingAssociationOptions,
});

module.exports = {
  Booking,
  BOOKING_STATUS,
};
