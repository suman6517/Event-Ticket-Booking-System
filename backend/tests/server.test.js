/**
 * Tests for wiring the Sequelize connection into Express startup.
 *
 * Contract under test (backend/src/server.js):
 *   startServer({ app, connectToDatabase, port })
 *     - awaits connectToDatabase() before calling app.listen(...)
 *     - resolves with the server returned by app.listen(...)
 *     - rejects when connectToDatabase() rejects, without starting Express
 *     - never logs database credentials on startup failure
 *
 * The Express app is mocked so the tests can verify that merely importing the
 * module never calls listen(); each test injects its own fake app, so no real
 * network port is opened.
 */

jest.mock("../src/app", () => ({ listen: jest.fn() }));

require("dotenv").config({ quiet: true });

if (!process.env.DB_PASSWORD) {
  throw new Error(
    "DB_PASSWORD must be configured in backend/.env to run the server startup tests."
  );
}

const { startServer } = require("../src/server");

const PORT = 5001;

describe("startServer", () => {
  let app;
  let connectToDatabase;
  let consoleLogSpy;
  let consoleErrorSpy;

  beforeEach(() => {
    app = { listen: jest.fn() };
    connectToDatabase = jest.fn();

    consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should not listen for HTTP requests just by being imported", () => {
    const { listen } = jest.requireMock("../src/app");

    expect(listen).not.toHaveBeenCalled();
  });

  it("should authenticate with the database before starting the HTTP server", async () => {
    const fakeServer = { close: jest.fn() };
    connectToDatabase.mockResolvedValue(undefined);
    app.listen.mockReturnValue(fakeServer);

    const server = await startServer({ app, connectToDatabase, port: PORT });

    expect(connectToDatabase).toHaveBeenCalledTimes(1);
    expect(app.listen).toHaveBeenCalledTimes(1);
    expect(app.listen.mock.calls[0][0]).toBe(PORT);
    expect(server).toBe(fakeServer);
    expect(connectToDatabase.mock.invocationCallOrder[0]).toBeLessThan(
      app.listen.mock.invocationCallOrder[0]
    );
  });

  it("should not start the HTTP server when database authentication fails", async () => {
    const databaseError = new Error("Access denied for user");
    connectToDatabase.mockRejectedValue(databaseError);

    await expect(
      startServer({ app, connectToDatabase, port: PORT })
    ).rejects.toThrow(databaseError.message);

    expect(app.listen).not.toHaveBeenCalled();
  });

  it("should handle startup errors without exposing the database password", async () => {
    const databaseError = new Error("Access denied for user");
    connectToDatabase.mockRejectedValue(databaseError);
    const password = process.env.DB_PASSWORD;

    let startupError;
    try {
      await startServer({ app, connectToDatabase, port: PORT });
    } catch (error) {
      startupError = error;
    }

    expect(startupError).toBeInstanceOf(Error);
    expect(startupError.message).not.toContain(password);
    expect(connectToDatabase).toHaveBeenCalledTimes(1);

    const loggedOutput = [...consoleLogSpy.mock.calls, ...consoleErrorSpy.mock.calls]
      .map((args) => args.map(String).join(" "))
      .join(" ");
    expect(loggedOutput).not.toContain(password);
  });
});
