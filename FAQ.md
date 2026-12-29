# Frequently asked questions

## What does AI Resume Builder do?

It helps you create structured resumes in the builder, analyse an existing resume against a target job description in the ATS analyzer and manage saved resumes and past analysis reports.

## Which file formats can the analyzer read?

The README lists PDF, DOCX and TXT uploads, with OCR support for scanned PDFs. If a file cannot be read, try exporting it again as a text based PDF or DOCX before uploading.

## How do I run the project locally?

Follow the setup steps in the README. You will need Node.js 20 or newer, a PostgreSQL database and the environment variables listed there. Create `.env.local` from the documented values, apply the Prisma migrations and start the development server.

## Do I need my own API key?

AI features use the Google Gemini API. The project supports bring your own key, so you can add your own Gemini API key in the app instead of relying on a shared one. Never commit a real key to the repository.

## The app fails to start. What should I check?

Confirm your Node.js version, check that every required variable is present in `.env.local` and make sure the database is reachable and migrated. The README lists the verification commands to run before opening a pull request.

## How do I contribute?

Read `CONTRIBUTING.md` first, then comment on an open issue with your approach and wait to be assigned before starting work. Keep pull requests focused and explain how you tested the change.

## Where should I report a bug or a security problem?

Open a GitHub issue for ordinary bugs, with the steps to reproduce the problem and what you expected to happen. For security problems, follow `SECURITY.md` instead of posting details in public.
