
const Event = require("../models/Event");

// Helper: Validate future date
const isFutureDate = (value) => {
  const date = new Date(value);
  return !Number.isNaN(date.getTime()) && date > new Date();
};

// Helper: Handle duplicate event code
const handleError = (error, res) => {
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Event code already exists",
    });
  }

  return res.status(500).json({
    success: false,
    message: "Internal server error",
  });
};

// 1. Create event (Admin only)
const createEvent = async (req, res) => {
  try {
    const {
      eventCode,
      name,
      venue,
      category,
      dateTime,
      ticketPrice,
      seatsAvailable,
    } = req.body;

    if (
      typeof eventCode !== "string" || !eventCode.trim() ||
      typeof name !== "string" || !name.trim() ||
      typeof venue !== "string" || !venue.trim() ||
      typeof category !== "string" || !category.trim() ||
      dateTime === undefined ||
      ticketPrice === undefined ||
      seatsAvailable === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "All event fields are required",
      });
    }

    if (!isFutureDate(dateTime)) {
      return res.status(400).json({
        success: false,
        message: Number.isNaN(new Date(dateTime).getTime())
          ? "Invalid event date"
          : "Event date must be in the future",
      });
    }

    if (
      typeof ticketPrice !== "number" ||
      !Number.isFinite(ticketPrice) ||
      ticketPrice < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Ticket price must be a non-negative number",
      });
    }

    if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
      return res.status(400).json({
        success: false,
        message: "Available seats must be a non-negative integer",
      });
    }

    const event = await Event.create({
      eventCode: eventCode.trim().toUpperCase(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim(),
      dateTime: new Date(dateTime),
      ticketPrice,
      seatsAvailable,
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    return handleError(error, res);
  }
};

// 2. Get upcoming events
const getEvents = async (req, res) => {
  try {
    const events = await Event.find({
      dateTime: { $gt: new Date() },
    }).sort({ dateTime: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    return handleError(error, res);
  }
};

// 3. Search and filter upcoming events
const searchEvents = async (req, res) => {
  try {
    const { q, category, venue } = req.query;

    const filters = {
      dateTime: { $gt: new Date() },
    };

    if (q && typeof q === "string") {
      filters.$or = [
        { name: { $regex: q, $options: "i" } },
        { eventCode: { $regex: q, $options: "i" } },
      ];
    }

    if (category && typeof category === "string") {
      filters.category = { $regex: category, $options: "i" };
    }

    if (venue && typeof venue === "string") {
      filters.venue = { $regex: venue, $options: "i" };
    }

    const events = await Event.find(filters).sort({ dateTime: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    return handleError(error, res);
  }
};

// 4. Update event (Admin only)
const updateEvent = async (req, res) => {
  try {
    const allowedFields = [
      "eventCode",
      "name",
      "venue",
      "category",
      "dateTime",
      "ticketPrice",
      "seatsAvailable",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid field is required",
      });
    }

    if (
      updates.eventCode !== undefined &&
      (typeof updates.eventCode !== "string" || !updates.eventCode.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Event code must be a non-empty string",
      });
    }

    if (updates.eventCode !== undefined) {
      updates.eventCode = updates.eventCode.trim().toUpperCase();
    }

    for (const field of ["name", "venue", "category"]) {
      if (updates[field] !== undefined) {
        if (typeof updates[field] !== "string" || !updates[field].trim()) {
          return res.status(400).json({
            success: false,
            message: `${field} must be a non-empty string`,
          });
        }

        updates[field] = updates[field].trim();
      }
    }

    if (updates.dateTime !== undefined) {
      if (!isFutureDate(updates.dateTime)) {
        return res.status(400).json({
          success: false,
          message: "Invalid or past event date",
        });
      }

      updates.dateTime = new Date(updates.dateTime);
    }

    if (updates.ticketPrice !== undefined) {
      if (
        typeof updates.ticketPrice !== "number" ||
        !Number.isFinite(updates.ticketPrice) ||
        updates.ticketPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Ticket price must be a non-negative number",
        });
      }
    }

    if (updates.seatsAvailable !== undefined) {
      if (
        !Number.isInteger(updates.seatsAvailable) ||
        updates.seatsAvailable < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Available seats must be a non-negative integer",
        });
      }
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    return handleError(error, res);
  }
};

// 5. Delete event (Admin only)
const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    return handleError(error, res);
  }
};

// 6. Add seats to an event (Admin only)
const addSeats = async (req, res) => {
  try {
    const { seats } = req.body;

    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({
        success: false,
        message: "Seats must be a positive integer",
      });
    }

    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { $inc: { seatsAvailable: seats } },
      { new: true, runValidators: true }
    );

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Seats added successfully",
      event,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    return handleError(error, res);
  }
};

module.exports = {
  createEvent,
  getEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  addSeats,
};
