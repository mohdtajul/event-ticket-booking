
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");

const User = require("../src/models/User");
const Event = require("../src/models/Event");
const Booking = require("../src/models/Booking");

const createUser = async (email = "user@example.com") => {
  const user = await User.create({
    name: "Test User",
    email,
    password: "hashedPassword123",
    role: "user",
  });

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET
  );

  return { user, token };
};

const createEvent = async (overrides = {}) => {
  return Event.create({
    eventCode: "EVT001",
    name: "Tech Conference",
    venue: "Bhopal",
    category: "Technology",
    dateTime: "2027-02-15T10:00:00.000Z",
    ticketPrice: 500,
    seatsAvailable: 100,
    ...overrides,
  });
};

describe("POST /api/events/:id/book", () => {
  test("should reject booking without authentication", async () => {
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ ticketCount: 2 });

    expect(response.statusCode).toBe(401);
  });

  test("should successfully book tickets and decrease available seats", async () => {
    const { user, token } = await createUser();
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 2 });

    expect(response.statusCode).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.booking.ticketCount).toBe(2);
    expect(response.body.booking.totalPrice).toBe(1000);
    expect(response.body.booking.ticketPrice).toBe(500);
    expect(response.body.booking.status).toBe("confirmed");

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(98);

    const savedBooking = await Booking.findOne({ user: user._id });
    expect(savedBooking).not.toBeNull();
  });

  test("should reject zero or negative ticket count", async () => {
    const { token } = await createUser();
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 0 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject non-integer ticket count", async () => {
    const { token } = await createUser();
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 2.5 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject booking when seats are insufficient", async () => {
    const { token } = await createUser();
    const event = await createEvent({ seatsAvailable: 2 });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 3 });

    expect(response.statusCode).toBe(400);

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(2);

    expect(await Booking.countDocuments()).toBe(0);
  });

  test("should reject booking for a past event", async () => {
    const { token } = await createUser();
    const event = await createEvent({
      dateTime: "2020-01-01T10:00:00.000Z",
    });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 1 });

    expect(response.statusCode).toBe(400);
  });

  test("should reject booking for a non-existent event", async () => {
    const { token } = await createUser();

    const response = await request(app)
      .post("/api/events/507f1f77bcf86cd799439011/book")
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 1 });

    expect(response.statusCode).toBe(404);
  });

  test("should preserve booking-time ticket price", async () => {
    const { token } = await createUser();
    const event = await createEvent({ ticketPrice: 500 });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set("Authorization", `Bearer ${token}`)
      .send({ ticketCount: 2 });

    expect(response.statusCode).toBe(201);

    event.ticketPrice = 800;
    await event.save();

    const booking = await Booking.findOne({ event: event._id });

    expect(booking.ticketPrice).toBe(500);
    expect(booking.totalPrice).toBe(1000);
  });
});

describe("GET /api/bookings/me", () => {
  test("should reject request without authentication", async () => {
    const response = await request(app).get("/api/bookings/me");

    expect(response.statusCode).toBe(401);
  });

  test("should return only logged-in user's bookings", async () => {
    const firstUser = await createUser("first@example.com");
    const secondUser = await createUser("second@example.com");

    const event = await createEvent();

    await Booking.create({
      user: firstUser.user._id,
      event: event._id,
      ticketCount: 2,
      ticketPrice: 500,
      totalPrice: 1000,
    });

    await Booking.create({
      user: secondUser.user._id,
      event: event._id,
      ticketCount: 1,
      ticketPrice: 500,
      totalPrice: 500,
    });

    const response = await request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${firstUser.token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.bookings[0].ticketCount).toBe(2);
  });
});

describe("POST /api/bookings/:id/cancel", () => {
  test("should reject cancellation without authentication", async () => {
    const { user } = await createUser();
    const event = await createEvent();

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      ticketCount: 2,
      ticketPrice: 500,
      totalPrice: 1000,
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`);

    expect(response.statusCode).toBe(401);
  });

  test("should cancel booking and restore seats", async () => {
    const { user, token } = await createUser();
    const event = await createEvent({ seatsAvailable: 98 });

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      ticketCount: 2,
      ticketPrice: 500,
      totalPrice: 1000,
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(response.body.booking.status).toBe("cancelled");

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(100);
  });

  test("should reject cancellation by another user", async () => {
    const { user } = await createUser("owner@example.com");
    const anotherUser = await createUser("another@example.com");
    const event = await createEvent();

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      ticketCount: 2,
      ticketPrice: 500,
      totalPrice: 1000,
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${anotherUser.token}`);

    expect(response.statusCode).toBe(403);
  });

  test("should reject cancellation if booking is already cancelled", async () => {
    const { user, token } = await createUser();
    const event = await createEvent();

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      ticketCount: 2,
      ticketPrice: 500,
      totalPrice: 1000,
      status: "cancelled",
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(400);
  });

  test("should reject cancellation after event has started", async () => {
    const { user, token } = await createUser();
    const event = await createEvent({
      dateTime: "2020-01-01T10:00:00.000Z",
    });

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      ticketCount: 2,
      ticketPrice: 500,
      totalPrice: 1000,
    });

    const response = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(400);

    const unchangedBooking = await Booking.findById(booking._id);
    expect(unchangedBooking.status).toBe("confirmed");
  });

  test("should return 404 for non-existent booking", async () => {
    const { token } = await createUser();

    const response = await request(app)
      .post("/api/bookings/507f1f77bcf86cd799439011/cancel")
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(404);
  });
});
