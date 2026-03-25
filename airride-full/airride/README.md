# ✈ AirRide — Backend

A **Next.js 14** fullstack backend for the AirRide airport transfer marketplace.

---

## Tech Stack

| Layer      | Choice                          |
|------------|---------------------------------|
| Framework  | Next.js 14 (App Router)         |
| Language   | TypeScript                      |
| Database   | PostgreSQL                      |
| ORM        | Prisma                          |
| Auth       | JWT (access + refresh rotation) |
| Validation | Zod                             |
| Passwords  | bcryptjs                        |

---

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env with your PostgreSQL connection string and JWT secrets
```

### 3. Set up the database
```bash
# Push schema to your DB
npm run db:push

# Or run migrations (recommended for production)
npm run db:migrate

# Seed with test data
npm run db:seed
```

### 4. Start dev server
```bash
npm run dev
```

---

## API Reference

### Auth

| Method | Endpoint              | Auth     | Description            |
|--------|-----------------------|----------|------------------------|
| POST   | `/api/auth/register`  | Public   | Register user/driver   |
| POST   | `/api/auth/login`     | Public   | Login, returns tokens  |
| POST   | `/api/auth/logout`    | Public   | Clears cookies         |

### Journeys

| Method | Endpoint               | Auth           | Description              |
|--------|------------------------|----------------|--------------------------|
| GET    | `/api/journeys`        | Public         | Search available rides   |
| POST   | `/api/journeys`        | Driver/Admin   | Post a new journey       |
| GET    | `/api/journeys/:id`    | Public         | Get journey details      |
| PATCH  | `/api/journeys/:id`    | Driver/Admin   | Edit journey             |
| DELETE | `/api/journeys/:id`    | Driver/Admin   | Cancel journey           |

### Bookings

| Method | Endpoint               | Auth        | Description                    |
|--------|------------------------|-------------|--------------------------------|
| GET    | `/api/bookings`        | Any auth    | List my bookings               |
| POST   | `/api/bookings`        | Any auth    | Book a journey                 |
| PATCH  | `/api/bookings/:id`    | Any auth    | Confirm / cancel / complete    |

### Admin

| Method | Endpoint                    | Auth  | Description             |
|--------|-----------------------------|-------|-------------------------|
| GET    | `/api/admin/users`          | Admin | List all users          |
| PATCH  | `/api/admin/users/:id`      | Admin | Approve driver / ban    |
| GET    | `/api/admin/journeys`       | Admin | Platform journey stats  |

---

## Journey Search Query Params

```
GET /api/journeys?destinationCode=MAN&date=2025-06-15&seats=2&maxPrice=30&page=1&limit=20
```

| Param             | Type   | Description                        |
|-------------------|--------|------------------------------------|
| `destinationCode` | string | 3-letter IATA code (e.g. MAN, LHR) |
| `date`            | string | ISO date YYYY-MM-DD                |
| `seats`           | number | Minimum seats needed               |
| `maxPrice`        | number | Maximum price per seat             |
| `page`            | number | Page number (default: 1)           |
| `limit`           | number | Results per page (default: 20)     |

---

## Auth Flow

```
Register/Login → access token (15m, httpOnly cookie) + refresh token (7d, httpOnly cookie)
                        ↓
          Protected routes read access cookie
                        ↓
       Token expired → POST /api/auth/refresh (not yet implemented — next step)
                        ↓
          Logout → both cookies cleared, refresh token revoked from DB
```

---

## Project Structure

```
airride/
├── prisma/
│   ├── schema.prisma        # Full DB schema
│   └── seed.ts              # Dev seed data
├── src/
│   ├── app/
│   │   └── api/
│   │       ├── auth/
│   │       │   ├── register/route.ts
│   │       │   ├── login/route.ts
│   │       │   └── logout/route.ts
│   │       ├── journeys/
│   │       │   ├── route.ts         # GET (search) + POST (create)
│   │       │   └── [id]/route.ts    # GET + PATCH + DELETE
│   │       ├── bookings/
│   │       │   ├── route.ts         # GET (my bookings) + POST (book)
│   │       │   └── [id]/route.ts    # PATCH (confirm/cancel/complete)
│   │       └── admin/
│   │           ├── users/
│   │           │   ├── route.ts        # GET all users
│   │           │   └── [id]/route.ts   # PATCH (approve/ban)
│   │           └── journeys/route.ts   # GET with platform stats
│   ├── lib/
│   │   ├── prisma.ts        # Prisma singleton
│   │   ├── jwt.ts           # Token sign/verify/rotate
│   │   ├── response.ts      # Typed API response helpers
│   │   └── schemas.ts       # Zod validation schemas
│   ├── middleware/
│   │   └── auth.ts          # withAuth() route wrapper
│   ├── middleware.ts         # Next.js edge middleware
│   └── types/
│       └── index.ts          # Shared TypeScript types
├── .env.example
├── package.json
└── README.md
```

---

## Test Accounts (after seeding)

| Role      | Email                       | Password    |
|-----------|-----------------------------|-------------|
| Admin     | admin@airride.co.uk         | admin1234   |
| Driver 1  | james.wilson@example.com    | password123 |
| Driver 2  | sarah.ahmed@example.com     | password123 |
| Passenger | passenger@example.com       | password123 |

---

## Next Steps

- `POST /api/auth/refresh` — silent token rotation
- `GET /api/drivers/me` — driver profile + dashboard stats
- `POST /api/auth/forgot-password` + reset flow
- Stripe integration for seat payments & driver payouts
- Push notifications for booking confirmations
- Google Maps Places API for origin autocomplete
