# SABHA — Event Ticket Booking

SABHA is a full-stack event ticket booking application for discovering events, reserving tickets, and managing event inventory. It includes a customer-facing React app and an admin console backed by a FastAPI API and MongoDB.

## Features

### Customers

- Register and sign in with JWT authentication.
- Browse upcoming concerts, conferences, sports, and theatre events.
- Search and filter events by keyword, venue, category, dates, and price.
- View event details, ticket prices, and current seat availability.
- Book multiple tickets and provide attendee names.
- Review booking details before confirming.
- View booking history, cancel eligible bookings, and start a new booking using previous ticket and attendee details.

### Administrators

- View event inventory and dashboard summaries.
- Create, edit, and delete events; add seats to events.
- View customer accounts and their booking histories, including attendee names, ticket quantities, prices, booking status, and timestamps.

### Booking behavior

- Seat inventory is updated atomically when a booking is placed.
- A booking stores a snapshot of the event and ticket price at booking time.
- Eligible cancellations restore seats to the event inventory.
- This project records bookings and totals; it does not process real payments.

## Technology

- **Frontend:** React 18, React Router, Vite, Tailwind CSS
- **Backend:** Python 3.10+, FastAPI, Pydantic
- **Database:** MongoDB with PyMongo
- **Authentication:** JWT, Argon2 password hashing

## Requirements

- Python 3.10 or later
- Node.js 18 or later and npm
- MongoDB running locally, or a MongoDB Atlas connection URI
- Git

## Setup

### 1. Clone the repository

```powershell
git clone https://github.com/Ilakiyaa2005/Ticket_Booking.git
cd Ticket_Booking
```

### 2. Configure and start the backend

Make sure MongoDB is running. The default local connection is `mongodb://localhost:27017`.

In PowerShell:

```powershell
cd backend
py -m venv .venv
Copy-Item .env.example .env
```

Open `backend/.env` and set a unique, strong `JWT_SECRET_KEY`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. For MongoDB Atlas, replace `MONGO_URI` with your Atlas connection URI. Do not commit `.env` or share its secrets.

Install dependencies and initialize the admin and sample events:

```powershell
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m scripts.seed_admin
.\.venv\Scripts\python.exe -m scripts.seed_events
```

Start the API from the `backend` directory:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Useful backend URLs:

- Health check: <http://localhost:8000/api/health>
- Interactive API documentation: <http://localhost:8000/docs>
- Alternative API documentation: <http://localhost:8000/redoc>

The admin account uses the values configured by `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`.

### 3. Configure and start the frontend

Open a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

Open <http://localhost:5173> in your browser. The frontend `.env.example` points the app to `http://localhost:8000`; change `VITE_API_BASE_URL` if your backend runs elsewhere.

### Linux and macOS virtual environment commands

If you are not using Windows PowerShell, create and activate the backend environment with:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
cp .env.example .env
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m scripts.seed_admin
python -m scripts.seed_events
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Run the frontend in a second terminal:

```bash
cd frontend
cp .env.example .env
npm ci
npm run dev
```

## Environment variables

Backend settings are read from `backend/.env`:

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection URI |
| `MONGO_DB_NAME` | Application database name |
| `MONGO_TEST_DB_NAME` | Separate database used by tests |
| `JWT_SECRET_KEY` | Secret used to sign access tokens |
| `JWT_ALGORITHM` | JWT signing algorithm |
| `JWT_EXPIRE_MINUTES` | Access-token lifetime |
| `ADMIN_NAME` | Seeded administrator display name |
| `ADMIN_EMAIL` | Seeded administrator login email |
| `ADMIN_PASSWORD` | Seeded administrator password |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |

The frontend reads `VITE_API_BASE_URL` from `frontend/.env`.

## API overview

All endpoints are documented at `/docs` when the backend is running.

| Method | Endpoint | Access |
| --- | --- | --- |
| `GET` | `/api/health` | Public |
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Signed-in user |
| `GET` | `/api/events` | Signed-in user |
| `GET` | `/api/events/search` | Signed-in user |
| `GET` | `/api/events/{event_id}` | Signed-in user |
| `POST` | `/api/events` | Admin |
| `PUT` | `/api/events/{event_id}` | Admin |
| `DELETE` | `/api/events/{event_id}` | Admin |
| `POST` | `/api/events/{event_id}/book` | Signed-in user |
| `POST` | `/api/events/{event_id}/add-seats` | Admin |
| `GET` | `/api/bookings/me` | Signed-in user |
| `POST` | `/api/bookings/{booking_id}/cancel` | Booking owner |
| `GET` | `/api/admin/users/bookings` | Admin |

Protected API endpoints use a Bearer access token returned by the login endpoint.

## Database

The application creates/uses a MongoDB database named `event_booking` by default, with these collections:

- `users` — customer and administrator accounts
- `events` — event details and available seat counts
- `bookings` — booking snapshots, attendee names, totals, and status

The database name and URI can be changed through `MONGO_DB_NAME` and `MONGO_URI`.

## Tests and production build

Run backend tests from the `backend` directory:

```powershell
.\.venv\Scripts\python.exe -m pytest
```

Tests use `MONGO_TEST_DB_NAME`. Keep it separate from any database containing data you need; the test fixtures clear test collections.

Build the frontend for production from the `frontend` directory:

```powershell
npm ci
npm run build
```

The generated frontend files are written to `frontend/dist/`.

## Security notes

- Never commit `.env` files, database credentials, JWT secrets, or real administrator passwords.
- Replace all example secrets with strong, unique values before running the application.
- Keep `MONGO_TEST_DB_NAME` separate from the application or production database.
- The admin users-and-bookings endpoint is restricted to authenticated administrators.
