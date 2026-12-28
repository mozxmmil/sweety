---
name: sweety-assessment-review
description: Review the Sweety Kenpath assessment against its required authentication, readings, reports, tests, and submission checklist.
---

# Sweety assessment review

1. Read the assessment requirements and submission checklist in ../../../README.md.
2. Verify that sign-up and login work and that direct API requests from one account cannot read, update, or delete another account's readings.
3. Check glucose bounds, missing values, non-integers, future dates, same-slot duplicates on creation and edit, and all four slots in a day. Check that the UI displays the validation errors.
4. Verify the daily, month-to-date, and prior-month reports. Test an empty period, a month boundary, and January rolling back to December of the prior year. Check statistics and daily slot labels.
5. Run the documented database migration, seed, build, and test workflow when available. Check the submission items, report failures, and identify any remaining requirements before optional work.
