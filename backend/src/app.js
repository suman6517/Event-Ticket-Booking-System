const cors = require("cors");
const express = require("express");

const {
  notFoundHandler,
  errorHandler,
} = require("./middleware/errorHandler");
const authRoutes = require("./routes/auth.routes");
const bookingRoutes = require("./routes/booking.routes");
const eventRoutes = require("./routes/event.routes");

// Browser origins allowed to call this API. Configure with CORS_ORIGINS
// (comma-separated) in backend/.env; defaults cover local Vite development
// (frontend/.env.example points the app at this backend). No wildcard:
// unlisted origins receive no Access-Control-Allow-Origin header, so
// browsers block their responses. Requests without an Origin header
// (curl/Postman/server-side clients) are unaffected.
const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const allowedOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const effectiveAllowedOrigins =
  allowedOrigins.length > 0 ? allowedOrigins : DEFAULT_ALLOWED_ORIGINS;

const corsOptions = {
  origin(origin, callback) {
    if (!origin || effectiveAllowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

const app = express();

// CORS must run before the routes so actual and preflight (OPTIONS)
// requests from the frontend are handled correctly.
app.use(cors(corsOptions));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api", bookingRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Ticket Booking API is running",
  });
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
