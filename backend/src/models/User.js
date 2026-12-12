const { DataTypes } = require("sequelize");

const { sequelize } = require("../config/database");

const USER_ROLES = ["USER", "ADMIN"];

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true,
      },
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM(...USER_ROLES),
      allowNull: false,
      defaultValue: "USER",
      validate: {
        isIn: [USER_ROLES],
      },
    },
  },
  {
    tableName: "users",
    timestamps: false,
  }
);

module.exports = { User };
