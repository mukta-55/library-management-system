# Deployment

The app is deployed in three parts: the API on Render, the client on Vercel and the database on Neon.

| Part     | Host                          | URL                                                     |
| -------- | ----------------------------- | ------------------------------------------------------- |
| Client   | Vercel (Hobby plan)           | https://library-management-system-ruddy-nine.vercel.app |
| API      | Render (free web service)     | https://library-api-rma9.onrender.com                   |
| Database | Neon (project `library-prod`) | not public                                              |

## Steps taken

### Database (Neon)

1. Created a new Neon project, `library-prod`, separate from the development database so no test data reached production.
2. Copied the **direct** connection string (Connection pooling off, so the hostname has no `-pooler`). Prisma Migrate needs the direct connection.

### api/ (Render)

1. Created a Web Service from the GitHub repository, branch `main`, with these settings:
   - Root Directory: `api`
   - Build Command: `npm install && npx prisma generate && npm run build`
   - Start Command: `npx prisma migrate deploy && node dist/main.js`
   - Instance type: Free
2. Set the environment variables:
   - `DATABASE_URL`: the Neon direct connection string.
   - `JWT_SECRET`: a random value generated with Render's Generate button.
   - `CORS_ORIGIN`: the exact Vercel URL (see the first issue below).
   - `NODE_VERSION`: `22.18.0`, the version used for development.
3. On the first start, `prisma migrate deploy` applied the two migrations to the empty production database.
4. Seeded the production database once from a local machine, with `DATABASE_URL` set to the production string for that single command: `npx ts-node prisma/seed.ts` (5 genres, 20 books, 3 spaces). The seed uses upserts, so running it again changes nothing.
5. Created the librarian account: registered it through `POST /auth/register`, then promoted it in the Neon SQL Editor:

   ```sql
   UPDATE "User" SET "role" = 'LIBRARIAN' WHERE "email" = 'librarian@example.com';
   ```

6. `api/src/main.ts` reads `PORT`, binds to `0.0.0.0` and allows only the origins listed in `CORS_ORIGIN` (it defaults to `http://localhost:5173` for local development).

### client/ (Vercel)

1. Imported the same repository. Root Directory: `client`, preset Vite, build command `npm run build`, output `dist`.
2. Set `VITE_API_URL` to the Render API URL, with no trailing slash. Vite embeds it at build time.
3. `client/vercel.json` rewrites every path to `/index.html`, so deep links such as `/books/3` do not return 404.
4. Set `CORS_ORIGIN` on Render to the Vercel production URL once it existed.

### Checks after deployment

- `GET /genres` returned the 5 seeded genres and `GET /books?limit=100` returned 20 books.
- A CORS preflight request from the Vercel origin received `access-control-allow-origin` for that exact origin.
- The librarian account logged in and received 200 from `GET /admin/bookings`.
- The catalog loads on the Vercel URL.

## Issues resolved

- **CORS origin with a trailing slash:** `CORS_ORIGIN` was first entered as `https://...vercel.app/`. Browsers send the origin without the slash and the match is exact, so every call would have been blocked. Removing the slash fixed it.
- **Pooled versus direct connection string:** `prisma migrate deploy` does not work through Neon's pooler. The production `DATABASE_URL` uses the direct host.
- **Connection string exposed during setup:** a database connection string appeared on screen during setup. The Neon role password was reset and Render's `DATABASE_URL` updated before the production seed.
- **Random secret in Windows PowerShell:** `[System.Security.Cryptography.RandomNumberGenerator]::GetBytes` does not exist in Windows PowerShell 5.1, so the JWT secret came from Render's Generate button.
- **Free instance sleeping:** Render's free web service sleeps after 15 minutes without traffic, and the first request afterwards can take about a minute. This is a limit of the free plan, not a fault.
- **Jest 30 could not load `@nestjs/testing`:** every `@nestjs/*` package in version 12 declares `"type": "module"`, and Jest in its default CommonJS mode fails with "Must use import to load ES Module". Compiling Nest through a transform fails because `@nestjs/common` uses `import.meta.url`, and Node 24 alone did not help. The fix is Jest's native ESM mode: the test scripts run `node --experimental-vm-modules`, and `jest.config.ts` and `test/jest-e2e.json` use `extensionsToTreatAsEsm` and ts-jest with `useESM`. In this mode the global `jest` object does not exist, so specs import it from `@jest/globals`.
- **TypeScript 6 and `rootDir`:** Jest failed under TypeScript 6 until `"rootDir": "./"` was added to `api/tsconfig.json`. `api/tsconfig.build.json` keeps `rootDir` at `./src` so the build output stays in `dist/`.
- **Neon cold start in development:** the first connection after a quiet period can fail with "Can't reach database server" while the database wakes. Retrying fixes it.
