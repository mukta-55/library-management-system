# Library Management System

A full-stack library app: a NestJS and Prisma API with a React client. Patrons browse the catalog, keep a reading list, request books and book study spaces. Librarians process the borrow requests.

Built solo for the PLP Full Stack Software Engineering capstone (Week 6). The core flows are deployed and working. The advanced feature (weekly calendar view) was not completed. See [Known gaps](#known-gaps).

## Live deployment

- Client (Vercel): https://library-management-system-ruddy-nine.vercel.app
- API (Render): https://library-api-rma9.onrender.com

The API runs on Render's free tier, which sleeps after 15 minutes without traffic. The first request after a quiet period can take about a minute. The database is a separate production project on Neon. Deployment steps and the issues resolved are in [DEPLOYMENT.md](DEPLOYMENT.md).

Patrons can register on the client's Register page. A demo librarian account exists on the live site (`librarian@example.com`); its password is shared on request. To make your own librarian, see [Setup](#setup).

## Screenshots

![Catalog with search and genre filter](docs/screenshots/catalog.png)

![Librarian borrow request page](docs/screenshots/admin-borrow-requests.png)

![Space booking with conflict message](docs/screenshots/space-booking.png)

## Features

### API (`api/`)

- Registration and login with JWT (`POST /auth/register`, `POST /auth/login`). Two roles exist: PATRON (the default) and LIBRARIAN.
- Genres: public list and detail. Create, update and delete are librarian-only.
- Books: public list with `genreId`, `search`, `page` and `limit` query parameters, and public detail. Create, update and delete are librarian-only.
- Borrow requests: a patron creates one (`POST /borrow-requests`) and lists their own (`GET /borrow-requests/mine`). Librarians list all requests and change their status (`/admin/borrow-requests`).
  - Allowed status moves: REQUESTED to APPROVED or CANCELLED, APPROVED to BORROWED or CANCELLED, BORROWED to RETURNED or OVERDUE, OVERDUE to RETURNED. Anything else returns 409.
  - The server sets the due date to 14 days ahead when a request becomes BORROWED.
  - On RETURNED the server calculates the fine: days late, rounded up, times 10.
- Space bookings: any logged-in user books a space for a date and time range (`POST /bookings`). Overlapping confirmed bookings on the same space and date return 409. An end time not after the start time returns 400. An unknown space returns 404. Librarians list all bookings (`GET /admin/bookings`).
- Seed data: 5 genres, 20 books and 3 study spaces.

### Client (`client/`)

- Catalog with search and genre filter, and a book detail page with a "Request to borrow" button for logged-in users.
- Register and login pages. The navbar shows My Requests, Admin (librarians only) and Logout according to the session.
- Reading list kept in React context and persisted in `localStorage`. Books are added and removed from the book cards, a reading list page lists them, and the navbar shows the count.
- My Requests page: the patron's own borrow requests with status, dates and fine.
- Librarian page: all borrow requests, with buttons for the valid next status of each. The route requires the LIBRARIAN role.
- Space booking form wired to the API, with success and conflict messages.

## Tech stack

- API: NestJS 12, TypeScript 6, Prisma 6.19.3, PostgreSQL (Neon), JWT, bcrypt, class-validator.
- Client: React with Vite, Tailwind CSS, react-router-dom, axios.
- Tests: Jest 30, ts-jest and supertest.
- Hosting: Render (API), Vercel (client), Neon (database).

## Setup

You need Node.js 22.12 or newer (developed on 22.18) and a PostgreSQL database.

1. Clone the repository and open a terminal in it.
2. API:
   1. `cd api`
   2. `npm install`
   3. Copy `.env.example` to `.env`. Set `DATABASE_URL` to your PostgreSQL connection string and add `JWT_SECRET` (any long random string). `CORS_ORIGIN` is optional and defaults to `http://localhost:5173`.
   4. `npx prisma generate`
   5. `npx prisma migrate deploy` applies the two existing migrations to your database.
   6. `npx ts-node prisma/seed.ts` loads the seed data.
   7. `npm run start:dev` starts the API on http://localhost:3000.
3. Client, in a second terminal:
   1. `cd client`
   2. `npm install`
   3. `npm run dev` starts the client on http://localhost:5173. `client/.env` already points `VITE_API_URL` at http://localhost:3000.
4. Registration creates PATRON accounts. To make a librarian, register normally, then run this against your database: `UPDATE "User" SET "role" = 'LIBRARIAN' WHERE "email" = 'you@example.com';`

## Tests

Run from `api/`. The scripts start Jest with `node --experimental-vm-modules`, because the Nest 12 packages are ESM-only (see [DEPLOYMENT.md](DEPLOYMENT.md)). Every test mocks Prisma, so none needs a database.

- `npm test` runs 3 unit suites (33 tests):
  - `src/borrow-requests/fine-calculator.spec.ts`: the fine calculation (2 tests).
  - `src/bookings/bookings.service.spec.ts`: booking validation, the overlap check (only CONFIRMED bookings, strict bounds so back-to-back slots are allowed), saving and listing (6 tests).
  - `src/borrow-requests/borrow-requests.service.spec.ts`: request creation, listing a patron's own requests, every valid and invalid status transition, the 14-day due date and the fine on return (25 tests).
- `npm run test:e2e` runs `test/roles.e2e-spec.ts` (40 tests) over real HTTP: 401 without a token, 403 for a patron on every librarian-only route, the librarian success paths, public routes, a patron's own borrow requests, and booking conflicts (409), validation errors (400) and unknown spaces (404).

## Known gaps

- The advanced feature (weekly calendar view for space bookings) was not built.
- There are no client pages for managing books, spaces or all bookings. The API endpoints exist, and the client has only the librarian borrow request page.
- Registration and login (`api/src/auth`) have no automated tests, and no test talks to a real database.
- `availableCopies` on a book is not changed by the borrow flow.
- The book detail page shows the genre id, not its name.
- The booking form's space list is hardcoded to the three seeded spaces (ids 1 to 3), because there is no endpoint that lists spaces.
- Tokens expire after one hour. An expired session shows an error message instead of redirecting to the login page.
- The commit history has a single contributor, because this was done solo.
