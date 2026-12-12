# Event Ticket Booking System

A full-stack event ticket booking application built with React, TypeScript, Node.js, Express, and PostgreSQL. The platform supports customer registration, event discovery, ticket booking, booking cancellation, and role-based event management for administrators.

## Live Application

- **Frontend:** https://event-ticket-booking-system-blush.vercel.app/
- **Backend API:** https://event-ticket-booking-api-wazd.onrender.com/
- **API Health Check:** https://event-ticket-booking-api-wazd.onrender.com/health
- **GitHub Repository:** https://github.com/SakshiParashar29/event-ticket-booking-system

## Features

### Customer

- Register and log in securely.
- Browse upcoming events.
- Search events by name, venue, and category.
- Filter events by date and ticket price.
- View event details and seat availability.
- Book one or multiple tickets.
- View personal booking history.
- Cancel eligible bookings.
- View booking status and total price.

### Administrator

- Secure administrator authentication.
- Create new events.
- Update existing events.
- Delete events when booking history does not prevent deletion.
- Add seats to existing events.
- View and manage upcoming events.

### Security and Business Rules

- Password hashing using Argon2id.
- JWT-based authentication.
- Role-based access control (ADMIN and CUSTOMER).
- Customers can access only their own bookings.
- Only booking owners can cancel their bookings.
- Booking is restricted for past events.
- Ticket quantities must be positive integers.
- Booking cannot exceed available seats.
- Atomic seat updates prevent overselling during concurrent bookings.
- Booking records preserve the total price at booking time.
- Cancelled bookings restore the available seats.
- Duplicate event codes are rejected.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma 7 |
| Authentication | JWT, Argon2id |
| Validation | Zod |
| Testing | Vitest, Supertest |
| Backend Hosting | Render |
| Frontend Hosting | Vercel |
| Database Hosting | Neon |

## Project Structure

```text
event-ticket-booking-system/
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.ts
│   │
│   ├── src/
│   │   ├── config/
│   │   ├── generated/
│   │   ├── middlewares/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── bookings/
│   │   │   ├── events/
│   │   │   └── health/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── prisma7.config.ts
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── routes/
│   │   └── types/
│   │
│   └── package.json
│
├── prompts/
│   └── AI conversation history
│
└── README.md
```

## Local Setup

### Prerequisites

- Node.js 22 or later
- npm
- PostgreSQL database
- Git

### 1. Clone the repository

```bash
git clone https://github.com/SakshiParashar29/event-ticket-booking-system.git

cd event-ticket-booking-system
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend/` directory:

```env
NODE_ENV=development
PORT=4000
CLIENT_ORIGIN=http://localhost:5173

DATABASE_URL=your_postgresql_connection_string
DIRECT_URL=your_direct_postgresql_connection_string

JWT_SECRET=your_secret_key_at_least_32_characters
JWT_ISSUER=event-ticket-booking-api
JWT_AUDIENCE=event-ticket-booking-client

ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_admin_password
```

Replace the placeholder values with your actual configuration. Never commit `.env` files or expose database credentials.

Generate the Prisma client and apply database migrations:

```bash
npm run db:generate
npm run db:deploy
```

Create the administrator account:

```bash
npm run db:seed
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

```text
http://localhost:4000
```

Health check:

```text
http://localhost:4000/health
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/`:

```env
VITE_API_BASE_URL=http://localhost:4000/api/v1
```

Start the frontend:

```bash
npm run dev
```

Frontend runs at:

```text
http://localhost:5173
```

## API Overview

All application API endpoints use the `/api/v1` prefix.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register` | Public | Register a customer |
| POST | `/auth/login` | Public | Authenticate user |
| GET | `/auth/me` | Authenticated | Get current user |
| GET | `/events` | Public | List and filter events |
| GET | `/events/:id` | Public | Get event details |
| POST | `/events` | Admin | Create event |
| PATCH | `/events/:id` | Admin | Update event |
| DELETE | `/events/:id` | Admin | Delete event |
| POST | `/events/:id/seats` | Admin | Add seats |
| POST | `/bookings` | Customer | Book tickets |
| GET | `/bookings` | Customer | List own bookings |
| GET | `/bookings/:id` | Customer | Get own booking |
| POST | `/bookings/:id/cancel` | Customer | Cancel own booking |

## Testing

Backend tests are implemented using Vitest and Supertest.

Run the backend test suite:

```bash
cd backend
npm test
```

Build the backend:

```bash
npm run build
```

Frontend checks:

```bash
cd frontend
npm run lint
npm run build
```

### Backend Test Report

The backend test suite completed successfully with **48 passing tests across 6 test files**.

Coverage areas include:

- Ticket quantity validation.
- Authentication and authorization.
- Health endpoint.
- Event management.
- Booking and cancellation.
- Concurrent booking and seat availability handling.

The deployed application was also manually tested for customer registration, login, administrator workflows, customer workflows, and API functionality.

## Screenshots

Add screenshots of the actual running application in this section.

Suggested screenshots:

1. Login page
2. Customer registration
3. Events listing and search/filter
4. Ticket booking confirmation
5. My Bookings page
6. Administrator dashboard
7. Event creation and editing
8. Seat management

## Screenshots

### 1. Login
![Login](screenshots/01-login.png)

### 2. Registration
![Register](screenshots/02-register.png)

### 3. Event Listing
![Event Listing](screenshots/03-event-listing.png)

### 4. Search and Filters
![Search and Filters](screenshots/04-search-and-filters.png)

### 5. My Bookings
![My Bookings](screenshots/05-my-bookings.png)

### 6. Admin Dashboard
![Admin Dashboard](screenshots/06-admin-dashboard.png)

## My AI Usage

AI tools were used as development assistants throughout the project.

They helped with:

- Understanding requirements and breaking them into smaller implementation tasks.
- Discussing backend architecture and database design.
- Reviewing API contracts and validation rules.
- Understanding authentication, authorization, and concurrency handling.
- Debugging errors during development and deployment.
- Reviewing test failures and improving implementation quality.
- Preparing documentation.

AI-generated suggestions were reviewed, tested, and adapted during implementation. The application was built and verified through local testing and live deployment.

The complete AI conversation history used during development is preserved in the `prompts/` directory, as required by the assignment.

## Deployment Architecture

```text
                Customer / Admin
                       |
                       v
                Vercel Frontend
                 (React + Vite)
                       |
                       | HTTPS REST API
                       v
                Render Backend
               (Node.js + Express)
                       |
                       | Prisma ORM
                       v
                 Neon PostgreSQL
```

## Author

**Sakshi Kumari**

GitHub: [SakshiParashar29](https://github.com/SakshiParashar29)

---

Built as part of the Incubyte Software Craftsperson Apprentice assignment.
