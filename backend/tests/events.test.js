
const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../src/app");
const User = require("../src/models/User");
const Event = require("../src/models/Event");

const createAdmin = async () => {
  const user = await User.create({
    name: "Admin User",
    email: "admin@example.com",
    password: "hashedPassword123",
    role: "admin",
  });

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET
  );

  return token;
};

const createUser = async () => {
  const user = await User.create({
    name: "Normal User",
    email: "user@example.com",
    password: "hashedPassword123",
    role: "user",
  });

  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET
  );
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

describe("POST /api/events", () => {
  test("should reject event creation when user is not authenticated", async () => {
    const response = await request(app)
      .post("/api/events")
      .send({});

    expect(response.statusCode).toBe(401);
  });

  test("should reject event creation when authenticated user is not admin", async () => {
    const token = await createUser();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({});

    expect(response.statusCode).toBe(403);
  });

  test("should create event when admin is authenticated", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "EVT001",
        name: "Tech Conference",
        venue: "Bhopal",
        category: "Technology",
        dateTime: "2027-02-15T10:00:00.000Z",
        ticketPrice: 500,
        seatsAvailable: 100,
      });

    expect(response.statusCode).toBe(201);
    expect(response.body.event.eventCode).toBe("EVT001");
  });

  test("should reject duplicate event code", async () => {
    const token = await createAdmin();
    await createEvent();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "EVT001",
        name: "Another Event",
        venue: "Bhopal",
        category: "Technology",
        dateTime: "2027-02-15T10:00:00.000Z",
        ticketPrice: 500,
        seatsAvailable: 100,
      });

    expect(response.statusCode).toBe(409);
  });

  test("should reject past event date", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "EVT002",
        name: "Past Event",
        venue: "Bhopal",
        category: "Technology",
        dateTime: "2020-01-01T10:00:00.000Z",
        ticketPrice: 500,
        seatsAvailable: 100,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Event date must be in the future");
  });

  test("should reject invalid event date", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "EVT003",
        name: "Invalid Event",
        venue: "Bhopal",
        category: "Technology",
        dateTime: "invalid-date",
        ticketPrice: 500,
        seatsAvailable: 100,
      });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe("Invalid event date");
  });

  test("should reject negative ticket price", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "EVT004",
        name: "Invalid Price Event",
        venue: "Bhopal",
        category: "Technology",
        dateTime: "2027-02-15T10:00:00.000Z",
        ticketPrice: -100,
        seatsAvailable: 100,
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject non-integer available seats", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({
        eventCode: "EVT005",
        name: "Invalid Seats Event",
        venue: "Bhopal",
        category: "Technology",
        dateTime: "2027-02-15T10:00:00.000Z",
        ticketPrice: 500,
        seatsAvailable: 10.5,
      });

    expect(response.statusCode).toBe(400);
  });

  test("should reject missing event fields", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Incomplete Event" });

    expect(response.statusCode).toBe(400);
  });
});

describe("GET /api/events", () => {
  test("should return upcoming events", async () => {
    await createEvent();

    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
    expect(response.body.events[0].name).toBe("Tech Conference");
  });

  test("should not return past events", async () => {
    await createEvent({
      dateTime: "2020-01-01T10:00:00.000Z",
    });

    const response = await request(app).get("/api/events");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(0);
  });
});

describe("GET /api/events/search", () => {
  test("should search events by name", async () => {
    await createEvent();

    const response = await request(app)
      .get("/api/events/search?q=Tech");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
  });

  test("should filter events by category", async () => {
    await createEvent();

    const response = await request(app)
      .get("/api/events/search?category=Technology");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
  });

  test("should filter events by venue", async () => {
    await createEvent();

    const response = await request(app)
      .get("/api/events/search?venue=Bhopal");

    expect(response.statusCode).toBe(200);
    expect(response.body.count).toBe(1);
  });
});

describe("PUT /api/events/:id", () => {
  test("should reject update without authentication", async () => {
    const event = await createEvent();

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .send({ name: "Updated Event" });

    expect(response.statusCode).toBe(401);
  });

  test("should reject update by normal user", async () => {
    const event = await createEvent();
    const token = await createUser();

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Event" });

    expect(response.statusCode).toBe(403);
  });

  test("should update event by admin", async () => {
    const event = await createEvent();
    const token = await createAdmin();

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Conference" });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.name).toBe("Updated Conference");
  });

  test("should return 404 for missing event", async () => {
    const token = await createAdmin();

    const response = await request(app)
      .put("/api/events/507f1f77bcf86cd799439011")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Event" });

    expect(response.statusCode).toBe(404);
  });
});

describe("DELETE /api/events/:id", () => {
  test("should reject delete without authentication", async () => {
    const event = await createEvent();

    const response = await request(app)
      .delete(`/api/events/${event._id}`);

    expect(response.statusCode).toBe(401);
  });

  test("should reject delete by normal user", async () => {
    const event = await createEvent();
    const token = await createUser();

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(403);
  });

  test("should delete event by admin", async () => {
    const event = await createEvent();
    const token = await createAdmin();

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.statusCode).toBe(200);
    expect(await Event.findById(event._id)).toBeNull();
  });
});

describe("POST /api/events/:id/add-seats", () => {
  test("should reject add seats without authentication", async () => {
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({ seats: 10 });

    expect(response.statusCode).toBe(401);
  });

  test("should reject add seats by normal user", async () => {
    const event = await createEvent();
    const token = await createUser();

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats: 10 });

    expect(response.statusCode).toBe(403);
  });

  test("should add seats by admin", async () => {
    const event = await createEvent();
    const token = await createAdmin();

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats: 50 });

    expect(response.statusCode).toBe(200);
    expect(response.body.event.seatsAvailable).toBe(150);
  });

  test("should reject invalid seat quantity", async () => {
    const event = await createEvent();
    const token = await createAdmin();

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seats: 0 });

    expect(response.statusCode).toBe(400);
  });
});
