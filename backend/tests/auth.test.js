const request = require("supertest");
const app = require("../src/app");

describe("POST /api/auth/register", () => {
    test("should register a new user successfully", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
                password: "Password123",
            });

        expect(response.statusCode).toBe(201);

        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("User registered successfully");

        expect(response.body.user).toHaveProperty("id");
        expect(response.body.user.name).toBe("Test User");
        expect(response.body.user.email).toBe("test@example.com");

        expect(response.body.user).not.toHaveProperty("password");
    });


    test("should reject registration when required fields are missing", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe(
            "Name, email and password are required"
        );
    });

    test("should reject registration with an already registered email", async () => {
        const userData = {
            name: "Test User",
            email: "duplicate@example.com",
            password: "Password123",
        };

        await request(app)
            .post("/api/auth/register")
            .send(userData);

        const response = await request(app)
            .post("/api/auth/register")
            .send(userData);

        expect(response.statusCode).toBe(409);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("Email already registered");
    });

    test("should store the password in hashed form", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Hash Test",
                email: "hash@example.com",
                password: "Password123",
            });

        const User = require("../src/models/User");
        const savedUser = await User.findOne({
            email: "hash@example.com",
        });

        expect(response.statusCode).toBe(201);
        expect(savedUser.password).not.toBe("Password123");
        expect(savedUser.password).toMatch(/^\$2[aby]\$/);
    });


    test("should reject an invalid email address", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "invalid-email",
                password: "Password123",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Please provide a valid email address"
        );
    });

    test("should reject a password shorter than 8 characters", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "short@example.com",
                password: "Pass123",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Password must be at least 8 characters long"
        );
    });

    test("should reject a name containing only whitespace", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "   ",
                email: "spaces@example.com",
                password: "Password123",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Name, email and password are required"
        );
    });

    test("should convert email to lowercase before saving", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "TEST@EXAMPLE.COM",
                password: "Password123",
            });

        const User = require("../src/models/User");

        const savedUser = await User.findOne({
            email: "test@example.com",
        });

        expect(response.statusCode).toBe(201);
        expect(savedUser.email).toBe("test@example.com");
    });


});


describe("POST /api/auth/login", () => {
    test("should return 400 when email is missing", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                password: "Password123",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Email and password are required"
        );
    });


    test("should return 400 when password is missing", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            "Email and password are required"
        );
    });



    test("should reject login with incorrect email or password", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "unknown@example.com",
                password: "WrongPassword123",
            });

        expect(response.statusCode).toBe(401);
        expect(response.body).toEqual({
            success: false,
            message: "Invalid email or password",
        });
    });



    test("should login successfully and return a JWT token", async () => {
        const User = require("../src/models/User");

        await User.create({
            name: "Test User",
            email: "test@example.com",
            password: await require("bcryptjs").hash("Password123", 10),
        });

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "Password123",
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.message).toBe("Login successful");
        expect(response.body.token).toBeDefined();
        expect(response.body.user.email).toBe("test@example.com");
        expect(response.body.user.password).toBeUndefined();
    });

});
