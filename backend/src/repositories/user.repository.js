const { User } = require("../models/User");

/**
 * Persistence operations for users. No HTTP or business logic belongs here.
 */
const findByEmail = (email) => User.findOne({ where: { email } });

const findById = (id) => User.findByPk(id);

const createUser = (attributes) => User.create(attributes);

module.exports = {
  findByEmail,
  findById,
  createUser,
};
