# Chapter 6 — MongoDB

This branch implements the Chapter 6 exercises on top of the Chapter 5 application. The API URLs remain compatible with the existing React client.

## 6.1 Local database and Compass

Start MongoDB with a persistent data directory and port 27017. In MongoDB Compass, connect to `mongodb://127.0.0.1:27017/`, create database `kambaz`, then create and import the matching JSON files under `Kambaz/Database`: `users`, `courses`, `modules`, `assignments`, and `enrollments`. Keep the string `_id` values. The original files contain 7 users, 4 courses, 6 modules, 9 assignments, and 13 enrollments.

## 6.2 Mongoose and account operations

Run `npm ci`, copy `.env.example` to `.env`, and run `npm run dev`. The server connects before registering routes. `GET /lab6/status` reports connection state without displaying the URI. Todo CRUD is under `/lab6/todos`. Account routes use the Users model and await DAO calls. User queries support ID, role, and case-insensitive partial first or last name. Username uniqueness is enforced by an index. Updating the signed-in user updates their session too.

The client implements Users, the shared People table, right-side details, name editing with pencil/check and Enter, email and role editing, creation, deletion, and independent role/name filters. Users navigation is visible to ADMIN accounts. Existing sample account `nick_fury` is assigned ADMIN for the textbook exercise.

## 6.3 Atlas and remote sessions

Use the existing free Kambaz Atlas cluster and `kambaz` database. Store the Atlas URI only in Render's `DATABASE_CONNECTION_STRING`. Set `CLIENT_URL` to the exact ch6 Vercel origin, `SERVER_URL` to the Render hostname without `https://`, `SERVER_ENV=production`, and a private `SESSION_SECRET`. MongoDB also stores the Express sessions. This course uses sample plaintext passwords as in the textbook.

The existing Atlas network rule permits only Render's outbound ranges, as authorized by the owner. A direct Compass connection from another computer requires adding that computer's IP. Do not widen network access without the owner's approval.

## 6.4 Kambaz persistence

Courses, modules, users, assignments and enrollments each have a schema, model, DAO and asynchronous routes. Courses support both list and primary-key lookup. Modules and assignments use a `course` string foreign key. Enrollments populate `CourseModel` and `UserModel`; creating a course enrolls the signed-in user. Deleting a course removes its enrollments. Course People reads only that course's enrolled users.

`dob`, `lastActivity`, course `startDate`/`endDate`, and enrollment `enrollmentDate` use Date schema fields. Client date inputs use calendar-date strings. Assignments preserve the existing editor's title, description, points, dates, assignment group, grade display, submission type, entry options and assignee.

## Validation

After importing the local fixtures and starting MongoDB:

```
npm run typecheck
npm run verify
```

Verification uses only the local `kambaz` database on port 27017 and starts a test API on port 4106. It creates uniquely named temporary records, checks CRUD/queries/enrollments and BSON Date fields, restarts that API, verifies document and session persistence, and removes its temporary records. It never uses the Atlas URI in `.env`.

## 6.5 Delivery

Push `ch6` in both repositories. Deploy the client ch6 preview to Vercel and this server to its separate HW6 Render service with build command `npm ci` and start command `npm start`. Keep the previous assignment's deployment unchanged. Configure `NEXT_PUBLIC_HTTP_SERVER` for the ch6 Vercel branch to the new API origin with no trailing slash, then redeploy. The ch6 preview must be publicly accessible. Submit its branch URL at the course website's A6 page.
