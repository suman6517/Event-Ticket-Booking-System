/**
 * Unit tests for the reusable role authorization middleware.
 *
 * Contract under test:
 *   backend/src/middleware/authorize.js
 *     - exports { authorize }
 *     - authorize(...allowedRoles) returns Express middleware
 *     - requires req.user and forwards AppError(401) when it is missing
 *     - compares req.user.role with the configured roles using exact matching
 *     - forwards AppError(403) for missing, unknown, or unpermitted roles
 *     - ignores any role supplied through req.body, req.query, or req.headers
 *     - rejects empty or invalid role configuration at creation time
 *     - never accesses the database
 *
 * The tests use plain mock req/res/next objects. They do not import Sequelize,
 * the User model, or any database configuration.
 */

const { AppError } = require("../src/errors/AppError");
const { authorize } = require("../src/middleware/authorize");

const ROLES = Object.freeze({
  USER: "USER",
  ADMIN: "ADMIN",
});

const createRequest = ({ user, body = {}, query = {}, headers = {} } = {}) => ({
  user,
  body,
  query,
  headers,
});

const invoke = (middleware, req) => {
  const res = {};
  const next = jest.fn();

  middleware(req, res, next);

  return { next, res };
};

const expectAllowed = (next) => {
  expect(next).toHaveBeenCalledTimes(1);
  expect(next).toHaveBeenCalledWith();
};

const getForwardedError = (next) => {
  expect(next).toHaveBeenCalledTimes(1);
  return next.mock.calls[0][0];
};

const expectDenied = (next, statusCode) => {
  const error = getForwardedError(next);

  expect(error).toBeInstanceOf(AppError);
  expect(error.statusCode).toBe(statusCode);
  expect(error.message).toEqual(expect.any(String));
};

describe("authorize middleware", () => {
  it("allows an ADMIN to access an ADMIN-only route", () => {
    const { next } = invoke(
      authorize(ROLES.ADMIN),
      createRequest({ user: { id: 1, role: ROLES.ADMIN } })
    );

    expectAllowed(next);
  });

  it("allows a USER to access a USER-only route", () => {
    const { next } = invoke(
      authorize(ROLES.USER),
      createRequest({ user: { id: 1, role: ROLES.USER } })
    );

    expectAllowed(next);
  });

  it("rejects a USER from an ADMIN-only route with 403", () => {
    const { next } = invoke(
      authorize(ROLES.ADMIN),
      createRequest({ user: { id: 1, role: ROLES.USER } })
    );

    expectDenied(next, 403);
  });

  it("rejects an ADMIN from a USER-only route with 403", () => {
    const { next } = invoke(
      authorize(ROLES.USER),
      createRequest({ user: { id: 1, role: ROLES.ADMIN } })
    );

    expectDenied(next, 403);
  });

  it.each([ROLES.USER, ROLES.ADMIN])(
    "allows a %s when multiple roles are configured",
    (role) => {
      const { next } = invoke(
        authorize(ROLES.USER, ROLES.ADMIN),
        createRequest({ user: { id: 1, role } })
      );

      expectAllowed(next);
    }
  );

  it("rejects a request with no authenticated user with 401", () => {
    const { next } = invoke(authorize(ROLES.ADMIN), createRequest());

    expectDenied(next, 401);
  });

  it("rejects a user with no role with 403", () => {
    const { next } = invoke(
      authorize(ROLES.ADMIN),
      createRequest({ user: { id: 1 } })
    );

    expectDenied(next, 403);
  });

  it("rejects an unknown role with 403", () => {
    const { next } = invoke(
      authorize(ROLES.ADMIN),
      createRequest({ user: { id: 1, role: "SUPERADMIN" } })
    );

    expectDenied(next, 403);
  });

  it.each(["body", "query", "headers"])(
    "does not trust a role supplied in req.%s",
    (property) => {
      const request = createRequest({
        user: { id: 1, role: ROLES.USER },
        [property]: { role: ROLES.ADMIN },
      });

      const { next } = invoke(authorize(ROLES.ADMIN), request);

      expectDenied(next, 403);
    }
  );

  it("rejects a missing authenticated user even when a role is spoofed", () => {
    const request = createRequest({
      body: { role: ROLES.ADMIN },
      query: { role: ROLES.ADMIN },
      headers: { role: ROLES.ADMIN },
    });

    const { next } = invoke(authorize(ROLES.ADMIN), request);

    expectDenied(next, 401);
  });

  it("never reaches the protected handler when access is denied", () => {
    const protectedHandler = jest.fn();
    const next = jest.fn((error) => {
      if (!error) {
        protectedHandler();
      }
    });

    authorize(ROLES.ADMIN)(
      createRequest({ user: { id: 1, role: ROLES.USER } }),
      {},
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(AppError);
    expect(protectedHandler).not.toHaveBeenCalled();
  });

  it("calls next exactly once for an authorized request", () => {
    const next = jest.fn();

    authorize(ROLES.USER)(
      createRequest({ user: { id: 1, role: ROLES.USER } }),
      {},
      next
    );

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0]).toEqual([]);
  });
});

describe("authorize role configuration", () => {
  it("rejects an empty allowed-roles configuration", () => {
    expect(() => authorize()).toThrow(AppError);
  });

  it.each([
    ["an unknown role", "SUPERADMIN"],
    ["a lowercase role", "admin"],
    ["a non-string role", 123],
    ["a null role", null],
    ["an empty role", ""],
    ["an array instead of rest arguments", [ROLES.ADMIN]],
  ])("rejects %s", (_description, role) => {
    expect(() => authorize(role)).toThrow(AppError);
  });
});
