# Contributions

This capstone was done solo. There are no teammates and no peer reviews.

## mukta-55 (sole contributor)

Built and committed everything in this repository:

- **Database:** Prisma schema, two migrations and the seed script.
- **Authentication:** registration and login with JWT, role checking with guards and a `@Roles` decorator.
- **Catalog:** genres and books endpoints with validation, search, genre filter and pagination.
- **Borrow requests:** creation, librarian status updates with enforced transitions, due dates, and the fine calculator with its unit test.
- **Space bookings:** booking creation with the overlap check, and the admin list.
- **Client (Weeks 3 to 5):** catalog page, book detail, register and login pages, protected route, reading list context and the booking form.
- **Week 6 (this capstone), each merged through its own pull request:**
  - `GET /borrow-requests/mine` for a patron's own requests (#1) and librarian-only guards on genre create, update and delete (#2), each tested with curl against the running API.
  - Jest native ESM mode so the Nest 12 test utilities load, plus the `BookingsService` unit tests (#3).
  - Production configuration: CORS origins from the environment, binding to `0.0.0.0` and the Vercel single-page-app rewrite (#4).
  - Deployment of the API on Render, the client on Vercel and the database on Neon, including seeding and creating the production librarian account.
  - Client pages: reading list, "My Requests", the role-aware navbar and auth helpers (#5), then the space booking form wired to the API, "Request to borrow" on the book detail page and the librarian borrow request page (#6).
  - Automated tests: unit tests for `BorrowRequestsService` and an end-to-end suite over HTTP for role checks, borrow requests and booking conflicts, with a mocked Prisma. It replaced the scaffold e2e spec, which needed a real database (branch `feature/tests`).

AI assistance: Claude was used for code suggestions, review and debugging. I ran, tested and committed all of the code.
