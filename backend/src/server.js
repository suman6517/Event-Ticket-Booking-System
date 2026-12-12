require("dotenv").config({ quiet: true });

const app = require("./app");
const { connectToDatabase: defaultConnectToDatabase } = require("./config/database");

const DEFAULT_PORT = 5000;

/**
 * Authenticates with MySQL before starting the Express HTTP server.
 *
 * Dependencies are injectable so startup can be tested without opening a
 * real network port. Database failures are propagated to the caller and
 * no credentials are logged.
 */
const startServer = async ({
  app: expressApp = app,
  connectToDatabase = defaultConnectToDatabase,
  port = process.env.PORT || DEFAULT_PORT,
} = {}) => {
  await connectToDatabase();

  return expressApp.listen(port, () => {
    console.log(`Server running on port ${port}`);
  });
};

if (require.main === module) {
  startServer().catch((error) => {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  });
}

module.exports = { startServer };
