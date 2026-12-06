# Kambaz Quizzes API

Linhao Jin · CS4550 Section 01 · Fall 2026

Requirements: https://kambaz.dev/2026/fall/webdev/project/quizzes

## Run

`npm ci`, then `npm start` (or `npm run dev`). Configure:

- `DATABASE_CONNECTION_STRING`: MongoDB URI with database name.
- `CLIENT_URL`: exact client origin, no trailing slash.
- `SERVER_ENV=production` on Render, for secure cross-site cookies.
- `SESSION_SECRET`: private random session-signing secret, required in production.
- `PORT`: supplied by the host.

All collections are prefixed `project_`, including sessions, separating Project records from HW6 even when sharing an Atlas database. Start with empty accounts/courses. Sign up as Faculty to create a course and quiz, and as Student to enroll and take it. No demo password or secret is committed.

## Routes

Course-scoped base: `/api/courses/:courseId/quizzes`.

- `GET/POST` base: list/create.
- `GET/PUT/DELETE /:quizId`: details/update/delete.
- `GET /:quizId/attempt`: recover active attempt or latest submitted result.
- `POST /:quizId/attempt`: start or resume (accessCode in request body).
- `PUT /:quizId/attempt/answers`: save questionId/answer.
- `POST /:quizId/attempt/submit`: submit server-saved answers.
- `POST /:quizId/preview`: faculty preview, without persistent student attempt.
- `POST /:quizId/preview/grade`: faculty preview grading.

Account/course/module/assignment endpoints are inherited and hardened with session, ownership and role checks. Faculty create and edit their courses; students enroll themselves and cannot modify course content. Student signup cannot create an ADMIN role, and profile updates cannot escalate privileges.

## Model and correctness

Users store salted scrypt password hashes. Courses reference the creator; enrollments connect users/courses. Quizzes embed the three question types. QuizAttemptState has one unique ID per user/quiz, an attempt counter, revision, active question snapshot and latest result. Atomic revision checks reject stale concurrent writes. Resuming does not increment the attempt counter. Time limits/until dates, answer locks and limits are enforced by the server. Expired attempts finalize their saved answers on the next request. Correct answers and access codes are not returned in student quiz/active-attempt responses.

## Verification

`npm run typecheck` and `npm run verify`.

Verification starts the API on port 4107, uses a unique local MongoDB database, and removes it on completion. Covers all question types, default settings, CRUD, validation, role/membership/ownership, publication and answer privacy, password hashing, course isolation, preview, server grading, process restart recovery, locks, expiration, limits and separate students. Do not point tests at Atlas.

The frontend repository contains `PROJECT.md` and `/project-guide` with the design diagram and full user guide. Deploy this branch to a separate service; retain the submitted HW6 service.
