# Sweety

Sweety is a personal blood glucose log built with React, Vite, TypeScript, BoardUI, Tailwind CSS, Express and PostgreSQL. It supports account creation, sign-in, daily readings, paginated history and calendar reports.

[Open the live demo](https://sweety.muzammil.live) · Use fictional data only.

![Sweety overview with fictional readings](docs/overview.png)

[Sign in](docs/signin.png) · [Mobile dashboard](docs/mobile.png) · [Add a reading](docs/entry.png) · [History](docs/history.png) · [Monthly progress](docs/report.png) · [Editable design](docs/forest-ivory.svg)

## Screenshots and demo data

The screenshots above show the dashboard, reading form, history and reports with fictional data. To try the hosted demo, create a test account and use fictional readings. To explore 62 days of sample history locally, follow step 4 below.

## Docker deployment

For a Vercel frontend and a Hostinger VPS, follow the [Docker Compose guide](docs/docker.md). It covers Express and PostgreSQL, persistent storage, health checks, HTTPS routing and the Vercel rewrite. The local setup below runs without Docker.

## Local setup

Use Node.js 24, npm and a running PostgreSQL instance. Create an empty database named `sweety` owned by your development user, for example with `createdb sweety`. Run these commands from the repository root.

1. Run `npm ci`.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL` to the connection string for the new database. Keep it local.
3. Run `npm run db:setup` to create the tables and constraints in `server/schema.sql`. Repeating this command leaves existing tables intact.
4. Optionally run `npm run seed` to create Maya Patel and 62 days of fictional data. Sign in as `maya@example.test` using the generated password printed once by the seed script. You can also set `DEMO_PASSWORD` in `.env` before the first seed. Repeating the seed leaves the account and its password unchanged.
5. Run `npm run dev` and visit the URL printed by Vite, usually http://localhost:5173. For separate terminals run `npm run api` and `npm run client`. Vite proxies requests under `/api` to Express at http://127.0.0.1:3081.
6. To preview the built client and API on one port, stop the development servers, run `npm run build`, then `npm start` and visit http://127.0.0.1:3081.

## Verification

- `npm test` runs Vitest and Supertest against PostgreSQL. Cases include bcrypt login, session invalidation, account isolation, duplicate insert races, edit conflicts, glucose bounds and calendar boundaries.
- `npm run build` checks TypeScript and bundles the client.
- After a build, run `npm run test:browser` for the Playwright flow. It uses installed Edge on Windows. On other systems run `npx playwright install chromium` first. The test exercises registration, sign-in, selected dates, invalid readings, duplicate and full slots, creation, editing, report periods, chart keyboard controls, mobile deletion and sign-out.

Both test suites create and drop their own randomly named schemas. Use a development database whose user can create schemas.

## Assessment requirements

- Users register with name, email and password. Passwords use bcrypt. Each API query scopes readings to the user behind the session cookie.
- Add, view, edit and delete readings. Each has a date, a time slot and a whole number from 40 to 600 mg/dL. Slots are morning fasting, after breakfast, after lunch and after dinner.
- Reject future dates and duplicate daily slots. PostgreSQL enforces four possible slot numbers and uniqueness per account, date and slot, even during simultaneous writes.
- Daily reports list the selected day's readings in slot order. Month to date starts on the first day of the selected month and includes the selected date. Previous month covers the entire calendar month immediately before the selected month.
- Reports show the highest, lowest, average to one decimal and count. Empty periods show a message. Charts leave gaps for days with no readings.

## Notes

Dates use the Asia/Kolkata calendar. PostgreSQL stores each date as a DATE without a time. Summary averages give each reading equal weight. The weekly chart ends on the selected day. Tap or drag across the chart to inspect a date. With keyboard focus on the chart, use the arrow keys or Home and End. History uses `GET /api/readings?page=1&limit=20`.

The project uses parameterized SQL through node-postgres. Session tokens expire after seven days, and the database only stores their digests. Production mode requires HTTPS for the session cookie. Use fictional data for this assessment. The hosted demo limits authentication requests at the reverse proxy. With more time, I would add account recovery, per-account rate limits, privacy controls and automated retention rules.
