
const express = require("express");
const { protect } = require("../middleware/authMiddleware");

const {
  getMyBookings,
  cancelBooking,
} = require("../controllers/bookingController");

const router = express.Router();

// Logged-in user's bookings
router.get("/me", protect, getMyBookings);

// Cancel a booking
router.post("/:id/cancel", protect, cancelBooking);

module.exports = router;
