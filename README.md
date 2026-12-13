# 🎟️ Tixora — Event Ticket Booking System

A full-stack event ticket booking application where users can discover events, book tickets, and manage their bookings. Administrators can create events, manage available seats, and maintain the event catalog.

Built using **React, Node.js, Express.js, and MySQL**, with a focus on clean architecture, secure authentication, and Test-Driven Development (TDD).

---

## ✨ Features

### 👤 User Features

- **Register and Login:** Create an account and securely log in.
- **Discover Events:** Browse all available events.
- **Search and Filter:** Find events by name, venue, category, date, and ticket price.
- **Event Details:** View event information, ticket prices, and available seats.
- **Book Tickets:** Select the number of tickets and confirm a booking.
- **Booking Confirmation:** View booking details immediately after booking.
- **My Bookings:** View booking history and upcoming tickets.
- **Cancel Bookings:** Cancel eligible bookings and automatically restore available seats.

### 🛠️ Admin Features

- **Admin Dashboard:** View event statistics and available seats.
- **Create Events:** Add new events with unique event codes.
- **Manage Events:** View, update, and delete events.
- **Add Seats:** Increase the available seats of an existing event.
- **Search Events:** Find events by name.
- **Safe Event Deletion:** Events with existing bookings cannot be deleted.

> **Note:** This project does not currently include a payment gateway. Bookings are confirmed immediately, and no real payment is processed.

---

## 🧰 Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, Vite 8, JavaScript |
| Styling | Tailwind CSS 4 |
| Routing | React Router 7 |
| API Communication | Axios |
| Authentication State | React Context API |
| Icons | Lucide React |
| Backend | Node.js, Express 5 |
| Database | MySQL 8 |
| ORM | Sequelize 6 |
| Authentication | JWT, bcrypt |
| Validation | Joi |
| Testing | Jest, Supertest |
| Database Migrations | Custom Sequelize migration runner |

---

## 📁 Project Structure

```text
Tixora/
│
├── backend/
│   ├── migrations/
│   ├── scripts/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── errors/
│   │   ├── middleware/
│   │   ├── mappers/
│   │   ├── models/
│   │   ├── repositories/
│   │   ├── routes/
│   │   └── services/
│   │
│   └── tests/
│
├── frontend/
│   └── src/
│       ├── api/
│       ├── assets/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── routes/
│       └── utils/
│
├── docker-compose.yml
├── README.md
└── prompts/                 # AI conversation history for submission
```

### Understanding the folders

**Backend**
- `config/` – Database configuration.
- `controllers/` – Handles incoming API requests and responses.
- `middleware/` – Authentication, authorization, validation and error handling.
- `models/` – Database models and relationships.
- `repositories/` – Database queries and operations.
- `routes/` – API endpoint definitions.
- `services/` – Main business logic.
- `migrations/` – Database schema changes.
- `tests/` – Automated unit and integration tests.

**Frontend**
- `api/` – Axios configuration and API functions.
- `components/` – Reusable UI components.
- `context/` – Global authentication state.
- `hooks/` – Reusable React hooks.
- `layouts/` – Shared page layouts.
- `pages/` – Application pages.
- `routes/` – Application routing and protected routes.
- `utils/` – Validation, formatting and helper functions.

---

# 🚀 Getting Started

Follow these steps to run the project on your local machine.

## 1. Prerequisites

Install the following before starting:

| Software | Purpose |
|---|---|
| Node.js 20+ | Run the backend and frontend |
| npm | Install project dependencies |
| MySQL 8 | Store application data |
| Git | Clone the repository |
| Docker Desktop | Recommended for running MySQL using Docker Compose |

Check your installations:

```bash
node -v
npm -v
git --version
docker --version
```

## 2. Clone the Repository

Open your terminal and run:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
```

Move into the project directory:

```bash
cd Tixora
```

Replace the repository URL with your actual GitHub repository URL.

## 3. Start MySQL

The project includes a Docker Compose configuration for local MySQL.

Make sure Docker Desktop is running.

From the root project directory, execute:

```bash
docker compose up -d
```

This starts the MySQL container and creates the configured database and application user.

Check whether the container is running:

```bash
docker ps
```

Make sure the MySQL container is healthy before continuing.

If you prefer an existing MySQL installation, configure the database and credentials according to your environment instead.

## 4. Configure the Backend

Open a new terminal.

Navigate to the backend directory:

```bash
cd backend
```

Install the dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Open `backend/.env` and configure your database credentials and JWT settings.

Example configuration:

```env
PORT=5001
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=3307
DB_NAME=event_booking
DB_USER=your_database_user
DB_PASSWORD=your_database_password

DB_TEST_NAME=event_booking_test

JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1h

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Use the actual database username and password configured in your Docker Compose or MySQL setup.

**Important:** Never share your real database password or JWT secret. The `.env` file should not be committed to GitHub.

## 5. Run Database Migrations

Make sure you are still inside the `backend/` directory.

Run:

```bash
npm run db:migrate
```

This creates the required database tables:

- users
- events
- bookings

Check the migration status:

```bash
npm run db:migrate:status
```

You should see all three migrations marked as applied (`up`).

The application uses database migrations to manage schema changes safely instead of deleting and recreating tables.

## 6. Start the Backend Server

From the `backend/` directory, execute:

```bash
npm start
```

The backend should start on:

```text
http://127.0.0.1:5001
```

Check whether the backend is running by opening:

```text
http://127.0.0.1:5001/api/health
```

Expected response:

```json
{
  "success": true,
  "message": "Event Ticket Booking API is running"
}
```

Keep this terminal running.

## 7. Configure the Frontend

Open a **second terminal**. Do not stop the backend.

Navigate to the frontend directory from the project root:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Create the frontend environment file:

```bash
cp .env.example .env.local
```

Open `frontend/.env.local` and configure:

```env
VITE_API_BASE_URL=http://127.0.0.1:5001/api
```

This tells the React application where the backend API is running.

## 8. Start the Frontend

From the `frontend/` directory, run:

```bash
npm run dev
```

Open the following URL in your browser:

**http://localhost:5173**

You should now see the Tixora landing page.

You can register an account, browse events and start using the application.

## 9. Build the Frontend

To generate the production build:

```bash
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

The generated files will be available inside:

```text
frontend/dist/
```

---

## 🔐 Admin Account Setup

Public registration always creates a normal `USER` account. Users cannot assign themselves the `ADMIN` role through the registration API.

To access the admin dashboard during local development:

1. Register a normal account.
2. Open your MySQL database.
3. Select the `event_booking` database.
4. Find your account in the `users` table.
5. Change its role to `ADMIN`.

Example SQL:

```sql
UPDATE users
SET role = 'ADMIN'
WHERE email = 'your-email@example.com';
```

6. Log out of the application.
7. Log in again to obtain a JWT containing the updated role.
8. Open `/admin`.

Only do this on a database you control. Never promote an account in a production database without proper authorization.

---

## 🗄️ Database Design

Tixora uses three main database tables.

### Users

Stores registered user information.

| Column | Description |
|---|---|
| id | Unique user ID |
| email | User email (unique) |
| password | Bcrypt-hashed password |
| role | USER or ADMIN |

### Events

Stores event information.

| Column | Description |
|---|---|
| id | Unique event ID |
| eventCode | Unique event code |
| name | Event name |
| venue | Event location |
| category | Event category |
| dateTime | Event date and time |
| ticketPrice | Price per ticket |
| availableSeats | Remaining seats |

### Bookings

Stores ticket booking information.

| Column | Description |
|---|---|
| id | Unique booking ID |
| userId | ID of the user who booked |
| eventId | ID of the event |
| tickets | Number of tickets booked |
| totalPrice | Total booking price |
| bookedAt | Booking date and time |
| status | confirmed or cancelled |

### Database Relationships

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : creates
    EVENTS ||--o{ BOOKINGS : receives

    USERS {
        int id PK
        string email UK
        string password
        enum role
    }

    EVENTS {
        int id PK
        string eventCode UK
        string name
        string venue
        string category
        datetime dateTime
        decimal ticketPrice
        int availableSeats
    }

    BOOKINGS {
        int id PK
        int userId FK
        int eventId FK
        int tickets
        decimal totalPrice
        datetime bookedAt
        enum status
    }
```

### Important Database Rules

- Every user has a unique email.
- Every event has a unique event code.
- A booking belongs to one user and one event.
- Booking records preserve the original total price.
- Foreign keys use `ON DELETE RESTRICT` and `ON UPDATE CASCADE`.
- Events with existing bookings cannot be deleted, preventing the loss of booking history.

---

## ⚙️ Backend Architecture

The backend follows a layered architecture to keep the code organized and maintainable.

```text
Client Request
      |
      v
    Routes
      |
      v
  Middleware
(Authentication,
 Authorization,
  Validation)
      |
      v
  Controller
      |
      v
   Service
      |
      v
 Repository
      |
      v
    Model
      |
      v
    MySQL
```

### What does each layer do?

- **Routes:** Defines which API endpoint should handle a request.
- **Middleware:** Checks authentication, permissions and request data.
- **Controllers:** Receives requests and sends HTTP responses.
- **Services:** Contains the actual business rules.
- **Repositories:** Handles database queries.
- **Models:** Defines database tables and relationships.

For example, when a user books tickets, the controller receives the request, the service checks availability and calculates the price, and the repository performs the database operations.

This separation makes the application easier to understand, test and maintain.

---

## 🔑 Authentication and Authorization

The application uses JWT-based authentication.

The authentication process works as follows:

1. A user registers with an email and password.
2. The password is hashed using bcrypt before storing it.
3. The user logs in with their credentials.
4. The backend verifies the password and generates a JWT.
5. The frontend stores the token.
6. Axios attaches the token to protected API requests.
7. The backend authentication middleware verifies the token.
8. Authorization middleware checks whether the user has the required role.

The frontend also verifies an existing session using `GET /api/auth/me` when the application loads.

**Important:** All important permissions are checked by the backend. Frontend route protection is only an additional user-experience feature.

---

## 📡 API Documentation

Base URL:

```text
http://127.0.0.1:5001/api
```

Authenticated requests require:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### Authentication APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a user |
| POST | `/auth/login` | Public | Login and receive JWT |
| GET | `/auth/me` | Authenticated | Get current user |

### Event APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/events` | ADMIN | Create an event |
| GET | `/events` | Public | Get all events |
| GET | `/events/search` | Public | Search and filter events |
| GET | `/events/:id` | Public | Get event details |
| PUT | `/events/:id` | ADMIN | Update an event |
| DELETE | `/events/:id` | ADMIN | Delete an event |
| POST | `/events/:id/add-seats` | ADMIN | Add available seats |

### Booking APIs

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/events/:id/book` | Authenticated | Book tickets |
| GET | `/bookings/me` | Authenticated | Get personal booking history |
| POST | `/bookings/:id/cancel` | Booking owner | Cancel a booking |

### Health API

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | Check backend status |

### Example: Register

```http
POST /api/auth/register
```

Request:

```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

### Example: Login

```http
POST /api/auth/login
```

Request:

```json
{
  "email": "user@example.com",
  "password": "Password123"
}
```

### Example: Create Event

```http
POST /api/events
```

Requires ADMIN authentication.

Request:

```json
{
  "eventCode": "EVT-2026-001",
  "name": "Stack Summit",
  "venue": "Bhrikutimandap",
  "category": "conference",
  "dateTime": "2026-12-20T00:00:00Z",
  "ticketPrice": 49.99,
  "availableSeats": 120
}
```

### Example: Book Tickets

```http
POST /api/events/1/book
```

Requires authentication.

Request:

```json
{
  "tickets": 2
}
```

### Example: Cancel Booking

```http
POST /api/bookings/1/cancel
```

Requires the booking owner's authentication.

The backend restores the cancelled ticket quantity to the event's available seats.

### Common HTTP Status Codes

| Status | Meaning |
|---|---|
| 200 | Request successful |
| 201 | Resource created |
| 400 | Invalid request |
| 401 | Authentication required or invalid token |
| 403 | Permission denied |
| 404 | Resource not found |
| 409 | Duplicate or conflicting operation |

---

## 🎫 How Ticket Booking Works

The booking process follows these steps:

1. The user opens the event discovery page.
2. The user selects an event.
3. The event details page displays its information.
4. The user chooses the number of tickets.
5. The application calculates the total price.
6. The user confirms the booking.
7. The backend checks available seats.
8. The backend creates the booking inside a database transaction.
9. Available seats are reduced.
10. The user receives a booking confirmation.

The backend uses database transactions and row locking to prevent multiple users from booking more tickets than are available.

The original booking price is saved as a snapshot, so changing the event price later does not change previous bookings.

### Cancellation

Users can cancel their own eligible bookings before the event starts.

When a booking is cancelled:

- Its status changes to `cancelled`.
- The booking record remains in the database.
- Available seats are restored.
- The same booking cannot be cancelled twice.

---

## 🖥️ Frontend Application

The frontend is a React single-page application built with Vite.

### Public Pages

- Landing page
- Login and registration
- Event discovery
- Event search and filtering
- Event details

### User Pages

- Ticket booking
- Booking confirmation
- User dashboard
- Booking history
- Upcoming tickets
- Booking cancellation

### Admin Pages

- Admin dashboard
- Event statistics
- Event creation
- Event editing
- Event deletion
- Add available seats

### Frontend Architecture

- React Router handles navigation.
- AuthContext manages login state and user information.
- Axios handles backend communication.
- ProtectedRoute controls access to user and admin pages.
- Reusable components keep the interface consistent.
- Tailwind CSS handles responsive styling.
- Lucide React provides icons.

The interface includes loading indicators, empty states, validation messages and error handling.

---

## 🧪 Testing

The backend uses Jest and Supertest for automated testing.

The test suite covers:

- User registration and login.
- Authentication and authorization.
- Event creation, reading, updating and deletion.
- Event search and filtering.
- Adding available seats.
- Ticket booking.
- Booking history.
- Ticket cancellation.
- Concurrent booking and cancellation.
- CORS and request validation.

### Run Backend Tests

Open a terminal and enter:

```bash
cd backend
```

Prepare the test database schema if necessary:

```bash
npm run db:migrate:test
```

Run all tests:

```bash
npm test
```

Tests use `event_booking_test`, not the production `event_booking` database.

The test database is guarded by a helper that prevents accidental execution against the production database.

### Frontend Build Verification

Open another terminal:

```bash
cd frontend
npm install
npm run build
```

The build output is generated inside `frontend/dist/`.

### Previous Verification Results

At the last completed project audit:

- Backend: 299 tests passed across 23 suites.
- Frontend: Production build completed successfully.
- End-to-end API workflow checks: 28/28 passed against the test backend.

These are the previous verification results, not a claim that the tests have been rerun after every subsequent documentation change.

---

## 🔧 Environment Variables

### Backend

Configure these inside `backend/.env`.

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| DB_HOST | MySQL host |
| DB_PORT | MySQL port |
| DB_NAME | Primary database name |
| DB_USER | MySQL username |
| DB_PASSWORD | MySQL password |
| DB_TEST_NAME | Test database name |
| JWT_SECRET | Secret used to sign JWTs |
| JWT_EXPIRES_IN | JWT expiration time |
| CORS_ORIGINS | Allowed frontend origins |

### Frontend

Configure this inside `frontend/.env.local`.

| Variable | Purpose |
|---|---|
| VITE_API_BASE_URL | Backend API base URL |

Example:

```env
VITE_API_BASE_URL=http://127.0.0.1:5001/api
```

The `.env.example` files contain example configurations. Create your own environment files before running the application.

Never commit actual credentials or secrets.

---

## 🛠️ Database Migration Commands

Run these commands from the `backend/` directory.

| Command | Purpose |
|---|---|
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:migrate:status` | Check migration status |
| `npm run db:migrate:undo` | Undo the latest migration |
| `npm run db:migrate:test` | Apply test database migrations |
| `npm run db:migrate:status:test` | Check test migration status |
| `npm run db:migrate:undo:test` | Undo the latest test migration |

The migration system tracks completed migrations using the `SequelizeMeta` table.

---

## ❓ Troubleshooting

| Problem | Possible Solution |
|---|---|
| MySQL connection refused | Check that MySQL or Docker is running and the port is correct. |
| Database does not exist | Check `DB_NAME` and create the database before migration. |
| Migration fails | Check database permissions and connection settings. |
| JWT secret missing | Configure `JWT_SECRET` in backend `.env`. |
| CORS error | Check that the frontend origin is included in `CORS_ORIGINS`. |
| Frontend cannot reach backend | Confirm that the backend is running on port 5001 and check `VITE_API_BASE_URL`. |
| Port already in use | Stop the existing process or configure another port. |
| 401 Unauthorized | Log in again and verify the JWT. |
| 403 Forbidden | Check the account role and resource ownership. |
| 409 when deleting event | The event has existing bookings and cannot be deleted. |

---

## 📸 Screenshots

Screenshots of the application will be added here for the final assessment submission.

Create the following directory:

```text
docs/
└── screenshots/
```

Suggested screenshots:

| Screenshot | Suggested filename |
|---|---|
| Landing Page | `home.png` |
| Registration | `register.png` |
| Login | `login.png` |
| Event Discovery | `events.png` |
| Event Search | `event-search.png` |
| Event Details | `event-details.png` |
| Ticket Booking | `booking.png` |
| Booking Confirmation | `booking-success.png` |
| User Dashboard | `user-dashboard.png` |
| Booking History | `booking-history.png` |
| Upcoming Tickets | `upcoming-tickets.png` |
| Cancellation Dialog | `cancel-booking.png` |
| Admin Dashboard | `admin-dashboard.png` |
| Create Event | `create-event.png` |
| Edit Event | `edit-event.png` |
| Add Seats | `add-seats.png` |
| Delete Confirmation | `delete-event.png` |

Only add screenshots after capturing the actual application. Do not use placeholder or generated screenshots as proof of implemented functionality.

---

## 🤖 My AI Usage

AI tools were part of my development process, but I used them as assistants rather than relying on them to build the entire project without understanding the code.

### 1. AI Tools I Used

**ChatGPT**

I used ChatGPT mainly for learning, planning and technical guidance.

Some examples:

- Understanding backend architecture and how different layers communicate.
- Learning about JWT authentication, middleware, database relationships and transactions.
- Understanding Test-Driven Development.
- Planning feature implementation and breaking larger tasks into smaller steps.
- Understanding errors and debugging problems during development.
- Preparing prompts and reviewing technical decisions.

**OpenCode**

I used OpenCode as an AI-assisted coding tool during implementation.

Some examples:

- Exploring the existing project structure before making changes.
- Writing tests before implementing new features.
- Implementing backend APIs and frontend components.
- Refactoring code while keeping the existing architecture.
- Debugging issues and reviewing test results.
- Updating project documentation.

### 2. How I Used AI During Development

I followed a step-by-step development process rather than asking AI to generate the entire application at once.

For backend development, I followed the RED → GREEN → REFACTOR approach:

1. **RED:** First, I asked the coding agent to write tests for the feature and verify that they failed for the expected reason.
2. **GREEN:** After reviewing the tests, I approved implementation of the minimum code needed to make them pass.
3. **REFACTOR:** Once the tests passed, I reviewed the implementation and checked whether the code could be improved without breaking existing functionality.

I followed the same staged approach for the frontend, implementing authentication, event discovery, ticket booking, the user dashboard and the admin dashboard separately.

I also used ChatGPT to understand concepts behind the implementation instead of simply copying code without understanding it.

### 3. How AI Impacted My Workflow

AI helped me save time on repetitive tasks, understand unfamiliar technologies and explore possible solutions more quickly.

One of the biggest benefits was test coverage. AI helped identify edge cases that are easy to overlook, such as:

- Two users attempting to book the last available seats.
- Cancelling the same booking more than once.
- Preventing users from accessing admin functionality.
- Handling duplicate event codes.
- Preventing deletion of events with existing bookings.
- Handling invalid or expired authentication tokens.

It also helped me understand and resolve integration issues between the frontend and backend.

However, AI-generated code was not automatically accepted. I reviewed the proposed changes, checked the tests, made decisions about implementation and verified the results before moving to the next stage.

### 4. My Reflection

Working with AI tools changed how I approached development.

Earlier, I mainly focused on writing code and making the feature work. During this project, I learned to spend more time understanding requirements, thinking about edge cases, writing tests and checking whether the implementation was actually reliable.

I also learned that getting working code is only one part of software development. Understanding why the code works, how different parts communicate and what can go wrong is equally important.

My biggest takeaway is that AI is most useful when I understand the problem myself and use it to improve my thinking and productivity. It should support my development process, not replace my understanding or responsibility for the code.

### 5. AI Conversation History

The assessment also requires documenting AI usage.

The relevant AI prompts and conversation history will be exported and organized inside the `prompts/` directory as part of the final submission.

Sensitive information such as database passwords, API secrets and authentication tokens must be removed before sharing conversation history.

---

## 🚧 Future Improvements

Some features that could be added in future versions:

- Integration with a real payment gateway.
- Event image uploads and image galleries.
- Email booking confirmations and reminders.
- Pagination for large event catalogs.
- Cloud deployment.
- Improved analytics for administrators.

These are possible future improvements and are not claimed as existing features.

---

## 📄 License

No license has been specified for this project yet.

---

**Built as a full-stack development project to practice backend engineering, frontend development, database design, API integration, authentication and reliable software testing.**