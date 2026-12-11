
const mongoose = require("mongoose");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// 1. Book tickets
const bookTicket = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { ticketCount } = req.body;
    const { id: eventId } = req.params;

    if (!Number.isInteger(ticketCount) || ticketCount < 1) {
      return res.status(400).json({
        success: false,
        message: "Ticket count must be a positive integer",
      });
    }

    let booking;

    await session.withTransaction(async () => {
      const event = await Event.findById(eventId).session(session);

      if (!event) {
        throw createError("Event not found", 404);
      }

      // Atomically reserve seats only if enough seats are available
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          dateTime: { $gt: new Date() },
          seatsAvailable: { $gte: ticketCount },
        },
        {
          $inc: { seatsAvailable: -ticketCount },
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedEvent) {
        throw createError(
          "Event has already started or insufficient seats available",
          400
        );
      }

      const totalPrice = updatedEvent.ticketPrice * ticketCount;

      const createdBookings = await Booking.create(
        [
          {
            user: req.user._id,
            event: updatedEvent._id,
            ticketCount,
            ticketPrice: updatedEvent.ticketPrice,
            totalPrice,
            status: "confirmed",
          },
        ],
        { session }
      );

      booking = createdBookings[0];
    });

    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      booking,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Internal server error",
    });
  } finally {
    await session.endSession();
  }
};

// 2. Get logged-in user's bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
    })
      .populate("event", "eventCode name venue category dateTime")
      .sort({ bookingDate: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

// 3. Cancel booking
const cancelBooking = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    let cancelledBooking;

    await session.withTransaction(async () => {
      const booking = await Booking.findById(req.params.id).session(session);

      if (!booking) {
        throw createError("Booking not found", 404);
      }

      // Only booking owner can cancel
      if (booking.user.toString() !== req.user._id.toString()) {
        throw createError("You cannot cancel this booking", 403);
      }

      if (booking.status === "cancelled") {
        throw createError("Booking is already cancelled", 400);
      }

      const event = await Event.findById(booking.event).session(session);

      if (!event) {
        throw createError("Associated event not found", 404);
      }

      if (event.dateTime <= new Date()) {
        throw createError(
          "Booking cannot be cancelled after the event has started",
          400
        );
      }

      // Change status only if booking is still confirmed
      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          status: "confirmed",
        },
        {
          $set: { status: "cancelled" },
        },
        {
          new: true,
          session,
        }
      );

      if (!updatedBooking) {
        throw createError("Booking is already cancelled", 400);
      }

      // Restore the cancelled tickets
      await Event.findByIdAndUpdate(
        booking.event,
        {
          $inc: { seatsAvailable: booking.ticketCount },
        },
        { session }
      );

      cancelledBooking = updatedBooking;
    });

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      booking: cancelledBooking,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Internal server error",
    });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  bookTicket,
  getMyBookings,
  cancelBooking,
};
