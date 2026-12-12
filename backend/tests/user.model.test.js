/**
 * RED-stage tests for the User model definition.
 *
 * Expected contract (to be implemented in GREEN):
 *   backend/src/models/User.js
 *     - exports the Sequelize User model as { User }
 *     - fields: id (auto-increment PK), email (required, unique, valid email),
 *       password (required string sized for a hash), role (USER | ADMIN, default USER)
 *     - the model does not hash or otherwise transform passwords
 *
 * These tests use Model.build(...).validate(), which runs Sequelize's
 * attribute validators without touching MySQL. Email uniqueness is inspected
 * at the model-declaration level; proving database enforcement requires a
 * dedicated test database, which is not configured yet (see the RED report).
 */

const { User } = require("../src/models/User");

const VALID_USER = {
  email: "user@example.com",
  password: "bcrypt-hash-value",
};

const getValidationErrorPaths = async (attributes) => {
  try {
    await User.build(attributes).validate();
    return [];
  } catch (error) {
    return error.errors.map((detail) => detail.path);
  }
};

describe("User model", () => {
  it("should define only the minimum required fields", () => {
    expect(User).toBeDefined();
    expect(Object.keys(User.getAttributes()).sort()).toEqual([
      "email",
      "id",
      "password",
      "role",
    ]);
  });

  it("should define id as an auto-generated primary key", () => {
    expect(User.primaryKeyAttribute).toBe("id");
    expect(User.getAttributes().id.autoIncrement).toBe(true);
  });

  it("should accept valid user attributes", async () => {
    const user = User.build(VALID_USER);

    await expect(user.validate()).resolves.toBe(user);
    expect(user.email).toBe(VALID_USER.email);
  });

  it("should require an email", async () => {
    const errorPaths = await getValidationErrorPaths({ password: "hash" });

    expect(errorPaths).toContain("email");
  });

  it("should reject an invalid email format", async () => {
    const errorPaths = await getValidationErrorPaths({
      ...VALID_USER,
      email: "not-an-email",
    });

    expect(errorPaths).toContain("email");
  });

  it("should declare email as unique", () => {
    expect(User.getAttributes().email.unique).toBe(true);
  });

  it("should require a password", async () => {
    const errorPaths = await getValidationErrorPaths({ email: "user@example.com" });

    expect(errorPaths).toContain("password");
  });

  it("should default the role to USER", () => {
    const user = User.build(VALID_USER);

    expect(user.role).toBe("USER");
    expect(User.getAttributes().role.defaultValue).toBe("USER");
  });

  it("should reject roles other than USER and ADMIN", async () => {
    const errorPaths = await getValidationErrorPaths({
      ...VALID_USER,
      role: "SUPERADMIN",
    });

    expect(errorPaths).toContain("role");
  });

  it("should accept the ADMIN role", async () => {
    const errorPaths = await getValidationErrorPaths({
      ...VALID_USER,
      role: "ADMIN",
    });

    expect(errorPaths).toEqual([]);
  });

  it("should store the password in a string field sized for a hash without transforming it", async () => {
    const passwordAttribute = User.getAttributes().password;
    const passwordLength = passwordAttribute.type.options?.length ?? 255;

    expect(passwordAttribute.type.key).toBe("STRING");
    expect(passwordLength).toBeGreaterThanOrEqual(60);
    expect(passwordAttribute.set).toBeUndefined();

    const hash = "hash-produced-outside-the-model";
    const user = User.build({ ...VALID_USER, password: hash });

    await user.validate();
    expect(user.password).toBe(hash);
  });
});
