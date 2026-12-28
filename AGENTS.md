# Sweety

Sweety is a blood glucose tracking web app for the Kenpath Junior Full Stack Developer assessment. Read README.md for the assignment requirements, submission checklist, and proposed stack.

## Implementation guidance

- Use React, a Node.js and Express API, and PostgreSQL as specified in the assignment.
- Build authentication, readings, and reports before choosing bonus features.
- Store passwords with bcrypt and scope every readings query and mutation to the authenticated user. Enforce the one-reading-per-user, date, and slot rule in PostgreSQL as well as server validation.
- Keep calendar dates consistent across the form, API, and reporting queries. Document the chosen timezone and the definition of the monthly report.
- Use fictional seed and demo data. Keep credentials and real readings out of Git and screenshots.
- Use the project skill at .agents/skills/sweety-assessment-review/SKILL.md to check assessment readiness.
