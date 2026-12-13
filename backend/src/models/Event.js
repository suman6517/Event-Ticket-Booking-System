const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const nonBlank = (fieldName) => ({
  notBlank(value) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw new Error(`${fieldName} is required`);
    }
  },
});

const Event = sequelize.define(
  "Event",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    eventCode: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: nonBlank("eventCode"),
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: nonBlank("name"),
    },
    venue: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: nonBlank("venue"),
    },
    category: {
      type: DataTypes.STRING(255),
      allowNull: false,
      validate: nonBlank("category"),
    },
    dateTime: {
      type: DataTypes.DATE,
      allowNull: false,
      validate: {
        isFuture(value) {
          const date = new Date(value);

          if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
            throw new Error("dateTime must be a valid future date");
          }
        },
      },
    },
    ticketPrice: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        isPositive(value) {
          const price = Number(value);

          if (!Number.isFinite(price) || price <= 0) {
            throw new Error("ticketPrice must be a positive number");
          }
        },
      },
    },
    availableSeats: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isPositiveInteger(value) {
          const seats = Number(value);

          if (!Number.isInteger(seats) || seats <= 0) {
            throw new Error("availableSeats must be a positive integer");
          }
        },
      },
    },
  },
  {
    tableName: "events",
    timestamps: false,
  }
);

module.exports = { Event };
