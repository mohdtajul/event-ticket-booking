# Event Ticket Booking System

A full-stack Event Ticket Booking System built using **React, Node.js, Express.js, and MongoDB**. The application allows users to browse events, search for events, book tickets, and manage their bookings. Administrators can create, update, delete events, and add available seats.

The project was developed using a **Test-Driven Development (TDD)** approach, with automated backend and frontend tests.

## 1. Features

### Authentication
- User registration and login.
- JWT-based authentication.
- Password hashing for secure password storage.
- Role-based access control for users and administrators.

### Event Management
- View upcoming events.
- Search events by name and other supported filters.
- Filter events by category and venue.
- Administrators can create, update, and delete events.
- Administrators can add seats to existing events.

### Ticket Booking
- Book tickets for available events.
- Validate ticket quantity before booking.
- Calculate the total booking price.
- View personal booking history.
- Cancel eligible bookings.
- Automatically restore available seats after cancellation.

### Security and Data Management
- Protected API routes using JWT authentication.
- Role-based authorization for administrative operations.
- MongoDB for persistent data storage.
- Booking ownership validation.
- MongoDB transactions for booking and cancellation operations.

## 2. Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, JavaScript, HTML5, CSS3 |
| Styling | Tailwind CSS |
| Frontend Build Tool | Vite |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| API Communication | Axios |
| Backend Testing | Jest, Supertest |
| Frontend Testing | Vitest, React Testing Library |
| Version Control | Git, GitHub |

## 3. Project Structure

```text
event-ticket-booking/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── eventController.js
│   │   │   └── bookingController.js
│   │   ├── middleware/
│   │   │   └── authMiddleware.js
│   │   ├── models/
│   │   │   ├── User.js
│   │   │   ├── Event.js
│   │   │   └── Booking.js
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── eventRoutes.js
│   │   │   └── bookingRoutes.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js
│   │   ├── context/
│   │   ├── pages/
│   │   ├── test/
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env
│   └── package.json
│
├── prompts/
├── screenshots/
├── TEST_REPORT.md
├── PROJECT_CONTEXT.md
├── .gitignore
└── README.md
```

## 4. Prerequisites

Make sure the following tools are installed:

- Node.js (LTS version recommended)
- npm
- MongoDB Atlas account or a local MongoDB instance
- Git

## 5. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/mohdtajul/event-ticket-booking.git
cd event-ticket-booking
```

### Step 2: Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=5005
MONGO_URI=your_mongodb_connection_string
TEST_MONGO_URI=your_test_database_connection_string
JWT_SECRET=your_secret_key
JWT_EXPIRES_IN=1d
```

Replace the placeholder values with your own MongoDB connection strings and JWT secret.

Start the backend development server:

```bash
npm run dev
```

The backend server will run at:

`http://localhost:5005`

Health check endpoint:

`http://localhost:5005/health`

### Step 3: Frontend Setup

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` directory:

```env
VITE_API_URL=http://localhost:5005/api
```

Start the frontend development server:

```bash
npm run dev
```

The frontend will be available at:

`http://localhost:5173`

## 6. API Documentation

All API endpoints are prefixed with:

`/api`

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate a user |

### Event APIs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/events` | Public | Get all events |
| GET | `/events/search` | Public | Search and filter events |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update an event |
| DELETE | `/events/:id` | Admin | Delete an event |
| POST | `/events/:id/book` | Authenticated | Book event tickets |
| POST | `/events/:id/add-seats` | Admin | Add seats to an event |

### Booking APIs

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/bookings/me` | Authenticated | Get current user's bookings |
| POST | `/bookings/:id/cancel` | Authenticated | Cancel a booking |

Protected endpoints require a valid JWT token in the request header:

```http
Authorization: Bearer <your_jwt_token>
```

## 7. Business Rules and Validations

The application implements the following business rules:

1. Every event must have a unique event code.
2. Ticket quantity must be an integer greater than or equal to one.
3. A booking cannot exceed the available seat count.
4. Past events cannot be booked.
5. The total booking price is calculated using the event's ticket price at booking time.
6. Only administrators can create, update, delete events, or add seats.
7. Users can view and cancel only their own bookings.
8. A booking can only be cancelled before its event starts.
9. A booking cannot be cancelled more than once.
10. Available seats are restored after a successful cancellation.

## 8. Testing

This project follows the Test-Driven Development (TDD) approach:

**Red → Green → Refactor**

Tests were written to validate expected behaviour before implementing or modifying the corresponding functionality.

### Backend Tests

The backend uses Jest and Supertest.

Run backend tests:

```bash
cd backend
npm test
```

### Frontend Tests

The frontend uses Vitest and React Testing Library.

Run frontend tests:

```bash
cd frontend
npm test
```

### Frontend Build

```bash
cd frontend
npm run build
```

### Frontend Lint

```bash
cd frontend
npm run lint
```

Refer to [TEST_REPORT.md](./TEST_REPORT.md) for the test execution summary.

## 9. Screenshots

Application screenshots are available in the `screenshots/` directory.

The screenshots cover the main application interfaces, including:

- User registration and login.
- Events listing and search.
- My Bookings page.
- Admin dashboard.

## 10. My AI Usage

AI tools were used as development assistants during this project.

### Tools Used
- ChatGPT

### How AI Was Used
- Understanding the requirements and breaking the project into smaller tasks.
- Discussing application structure and implementation approaches.
- Identifying bugs and debugging issues.
- Reviewing test cases and improving code quality.
- Assisting with documentation and project setup.

### Reflection

AI was used as an assistant, not as a replacement for understanding the implementation. I reviewed the suggested solutions, ran the application, executed tests, and worked through debugging issues during development.

The project helped me understand the practical application of TDD, REST API development, authentication, database operations, and full-stack integration.

## 11. Important Notes

- Keep environment variables and secrets out of version control.
- Create separate MongoDB databases for development and testing.
- Ensure the backend is running before using the frontend.
- Administrative operations require an authenticated administrator account.
- Do not commit `node_modules`, build output, or environment files.