# Sweety

A blood glucose tracker for the Kenpath Junior Full Stack Developer assessment. The assignment email lists Monday, 28 December 2026 as the deadline and asks for submission within three days of receipt.

## Assessment requirements

- Use React for the client, Node.js and Express for the API, and PostgreSQL for data.
- Support sign-up with name, email and password, then login. Hash passwords with bcrypt and restrict each account to its own readings.
- Let users add, view, edit and delete readings. Each reading has a calendar date, a time slot, and a glucose value in mg/dL. Slots are morning fasting, after breakfast, after lunch, and after dinner.
- Require a whole-number value from 40 to 600 inclusive. Reject future dates, duplicate slots on the same date, and more than four daily readings per user. Show a clear error for each validation rule.
- Show highest, lowest, average rounded to one decimal, and reading count in every report. Show a friendly empty state if there are no readings.
- Daily covers the selected date and lists each reading with its slot. Month-to-date runs from the first day of the selected month through the selected date. Monthly covers the entire previous calendar month.

Optional work includes pagination, charts, Docker, frontend form tests, Redis caching, a BullMQ reminder job, and a doctor role. Complete and test the required flow first.

## Proposed stack

| Area | Default |
| --- | --- |
| Client | React, Vite and TypeScript |
| UI | Tailwind CSS and BoardUI |
| API | Node.js, Express and TypeScript |
| Database | PostgreSQL with SQL constraints and node-postgres |
| Auth | bcrypt and a cookie-based session |
| Tests | Vitest and Supertest |

## Submission checklist

- [ ] Public GitHub repository with regular commits.
- [ ] README with installation, database setup, server and client commands, and test instructions.
- [ ] A Notes section covering assumptions and what to improve with more time.
- [ ] An .env.example with the required variables and placeholder values.
- [ ] A seed script with a demo account and fictional readings.
- [ ] Screenshots or a two- to three-minute demo recording.
- [ ] Reply in the original Kenpath thread with the repository link and the screenshots or recording.

