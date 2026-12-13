const express = require("express");

const {
  notFoundHandler,
  errorHandler,
} = require("./middleware/errorHandler");
const authRoutes = require("./routes/auth.routes");
const bookingRoutes = require("./routes/booking.routes");
const eventRoutes = require("./routes/event.routes");

const app = express();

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
