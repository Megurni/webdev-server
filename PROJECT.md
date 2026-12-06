# Kambaz Quizzes — first milestone

Requirements: https://kambaz.dev/2026/fall/webdev/project/quizzes

Branch `codex/project-quizzes` starts from the submitted HW6 server. Quiz data lives in the `quizzes` collection with a course foreign key.

Endpoints:

- `GET /api/courses/:courseId/quizzes`
- `POST /api/courses/:courseId/quizzes`
- `GET /api/courses/:courseId/quizzes/:quizId`
- `PUT /api/courses/:courseId/quizzes/:quizId`
- `DELETE /api/courses/:courseId/quizzes/:quizId`

All endpoints require a signed-in course member. Only FACULTY/ADMIN members can create, edit, publish or delete. Students only receive published quizzes, without access codes. Creation always starts unpublished. Updates use an allowlist and cannot move quizzes between courses or forge question totals.

Run `npm run typecheck` and `npx tsx scripts/verify-quizzes.ts`. The integration check uses a unique disposable database on local MongoDB port 27017 and removes it after completion; it never reads the Atlas connection from `.env`.

Question models, student attempts, grading and runtime enforcement of quiz settings are the next milestone. The inherited HW6 account/course endpoints also require a project-wide authorization review. This is an implementation starting point, not a finished final project.
