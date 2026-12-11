
const express = require("express");

const authRoutes = require("./routes/authRoutes");

const app = express();

app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Event Booking API is running",
  });
});

// Authentication routes
app.use("/api/auth", authRoutes);

module.exports = app;
