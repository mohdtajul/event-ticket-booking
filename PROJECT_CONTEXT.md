
# Project Context

## 1. Project Overview

Event Ticket Booking System is a full-stack web application where users can register, log in, browse events, book tickets, and manage their bookings. Administrators can manage events and available seats.

## 2. Application Architecture

The application has two main parts:

- Frontend: React application that provides the user interface.
- Backend: Node.js and Express REST API that handles authentication, event management, and bookings.
- Database: MongoDB with Mongoose for persistent data storage.

The frontend communicates with the backend through HTTP requests using Axios.

## 3. Backend Structure

- `config/`: Database connection configuration.
- `models/`: MongoDB schemas for User, Event, and Booking.
- `controllers/`: Application logic for authentication, events, and bookings.
- `routes/`: API route definitions.
- `middleware/`: Authentication and authorization checks.
- `app.js`: Express application configuration and route registration.
- `server.js`: Starts the server and establishes the database connection.

## 4. Frontend Structure

- `pages/`: Registration, login, events, bookings, and admin dashboard pages.
- `context/`: Authentication state management.
- `api/`: Axios configuration for backend communication.
- `test/`: Frontend test configuration.
- `App.jsx`: Main application component and routing.
- `main.jsx`: Frontend entry point.

## 5. Authentication and Authorization

- Users can register and log in.
- Passwords are hashed before being stored.
- JWT tokens are used to authenticate protected API requests.
- Role-based authorization restricts administrative operations to admins.
- Users can access and manage only their own bookings.

## 6. Booking Workflow

1. An authenticated user selects an event.
2. The requested ticket quantity is validated.
3. The system checks event availability and booking eligibility.
4. The booking is stored with the ticket quantity and total price.
5. Available seats are updated.
6. Users can view their bookings and cancel eligible bookings.
7. On successful cancellation, the seats are restored.

MongoDB transactions are used for booking and cancellation operations to maintain consistency between booking records and event seat availability.

## 7. Testing Approach

The project follows the Red-Green-Refactor TDD cycle.

- Backend: Jest and Supertest.
- Frontend: Vitest and React Testing Library.

Refer to `TEST_REPORT.md` for the test execution results.

## 8. Development Notes

- Backend and frontend run as separate applications.
- Environment variables are used for configuration and secrets.
- MongoDB is used for persistent storage.
- The frontend accesses the backend through the configured API URL.
EOF
