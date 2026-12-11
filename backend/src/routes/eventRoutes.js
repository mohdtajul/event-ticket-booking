
const express = require("express");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const {
  createEvent,
  getEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} = require("../controllers/eventController");

const { bookTicket } = require("../controllers/bookingController");

const router = express.Router();

// Public routes
router.get("/search", searchEvents);
router.get("/", getEvents);

// Admin-only routes
router.post("/", protect, adminOnly, createEvent);
router.put("/:id", protect, adminOnly, updateEvent);
router.delete("/:id", protect, adminOnly, deleteEvent);
router.post("/:id/add-seats", protect, adminOnly, addSeats);

// Book tickets - authenticated users
router.post("/:id/book", protect, bookTicket);

module.exports = router;
