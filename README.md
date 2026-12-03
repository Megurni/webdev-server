# Kambaz — Chapter 6 MongoDB server

All Kambaz and Lab 6 records are stored in MongoDB through Mongoose schemas, models, and DAOs. Sessions are also stored in MongoDB so signing in survives a Node restart. The API preserves the Chapter 5 URLs.

## Local setup

```sh
npm ci
cp .env.example .env
# Start MongoDB locally, or set DATABASE_CONNECTION_STRING to your Atlas URI.
npm run seed
npm run dev
```

The seed command inserts missing sample documents without replacing existing data. It imports users, courses, modules, assignments, and enrollments. Sample accounts include `iron_man / stark123` (student) and `nick_fury / fury123` (administrator).

## Deployment

Deploy this repository's `ch6` branch as a **new** Render web service. Keep A5's service unchanged. Use `npm ci` to build and `npm start` to start. Set these private environment variables in Render:

- `DATABASE_CONNECTION_STRING`: Atlas URI with `/kambaz` before `?`; URL-encode the password.
- `CLIENT_URL`: the exact ch6 Vercel preview origin (comma-separated origins are supported).
- `SERVER_URL`: Render hostname.
- `SERVER_ENV=production`.
- `SESSION_SECRET`: a long random secret.

Run `npm run seed` once with the same Atlas connection string. In Vercel, set `NEXT_PUBLIC_HTTP_SERVER` **for the ch6 preview branch** to the new Render HTTPS origin and redeploy. Keep deployment access public for grading. Never commit credentials.

## Validation

```sh
npm run typecheck
npm run verify
```

The verification starts an isolated real MongoDB process, seeds it, and checks todo/course/module/assignment/user CRUD, role/name queries, duplicate usernames, enrollment idempotency, course isolation, and data plus session persistence across a Node restart. Its database is discarded afterward. The first verification downloads an official MongoDB binary.

`GET /lab6/status` reports the live Mongoose connection and whether the URI is configured, without revealing the URI. Lab 6 CRUD is under `/lab6/todos`; Kambaz resources are under `/api`. Deleting a course or user also removes its dependent enrollments.
