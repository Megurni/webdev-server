import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import mongoose from "mongoose";

const uri = "mongodb://127.0.0.1:27017/kambaz";
const base = "http://localhost:4106";
let server: ReturnType<typeof spawn>;
let cookie = "";
let userId = "", courseId = "", moduleId = "", assignmentId = "", todoId = "";
const request = async (path: string, method = "GET", body?: unknown, expected = 200) => {
  const response = await fetch(base + path, {
    method, headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  assert.equal(response.status, expected, `${method} ${path}`);
  const next = response.headers.get("set-cookie");
  if (next) cookie = next.split(";")[0];
  const text = await response.text();
  try { return JSON.parse(text); } catch { return text; }
};
const start = async () => {
  server = spawn(process.execPath, ["--import", "tsx", "index.ts"], {
    env: { ...process.env, PORT: "4106", SERVER_ENV: "development", DATABASE_CONNECTION_STRING: uri, SESSION_SECRET: "hw6-local-verification", CLIENT_URL: "http://localhost:3000" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  await new Promise<void>((resolve, reject) => {
    let output = "";
    server.stdout.on("data", data => { if (String(data).includes("listening")) resolve(); });
    server.stderr.on("data", data => { output += data; });
    server.once("exit", code => reject(new Error(`Verification server exited ${code}: ${output}`)));
  });
};
const stop = async () => { if (server && server.exitCode === null) { const exited = once(server, "exit"); server.kill("SIGTERM"); await exited; } };
try {
  await start();
  await mongoose.connect(uri);
  const status = await request("/lab6/status");
  assert.equal(status.mongo, true); assert.equal(status.database, "kambaz");
  const users = await request("/api/users");
  assert.ok(users.length >= 7); assert.ok(users.every(user => !user.password));
  assert.equal((await request("/api/users/123")).firstName, "Tony");
  assert.ok((await request("/api/users?role=STUDENT")).every(user => user.role === "STUDENT"));
  assert.ok((await request("/api/users?name=sTaRk")).some(user => user._id === "123"));
  console.log("PASS 6.2.1–6.2.5: Mongo connection, imported users, ID/role/case-insensitive name queries.");

  const username = `hw6-verify-${Date.now()}`;
  const credentials = { username, password: "local-verification" };
  const user = await request("/api/users/signup", "POST", { ...credentials, firstName: "Linhao", lastName: "Verification", role: "STUDENT", dob: "2000-01-02", lastActivity: "2026-12-05" });
  userId = user._id; assert.ok(!user.password);
  await request("/api/users/signup", "POST", credentials, 400);
  await request("/api/users/signin", "POST", { ...credentials, password: "incorrect" }, 401);
  assert.equal((await request("/api/users/signin", "POST", credentials))._id, userId);
  const changed = await request(`/api/users/${userId}`, "PUT", { firstName: "Updated", lastName: "Verification Name", email: "hw6@example.com", role: "TA" });
  assert.equal(changed.username, username); assert.equal(changed.role, "TA");
  assert.equal((await request("/api/users/profile")).email, "hw6@example.com");
  const rawUser = await mongoose.connection.db.collection("users").findOne({ _id: userId } as never);
  assert.ok(rawUser.dob instanceof Date); assert.ok(rawUser.lastActivity instanceof Date);
  console.log("PASS 6.2.6: signup/signin, duplicate rejection, name/email/role save, current-session synchronization, Date fields.");

  const courses = await request("/api/courses"); assert.ok(courses.length >= 3);
  assert.equal((await request(`/api/courses/${courses[0]._id}`)).name, courses[0].name);
  const created = await request("/api/users/current/courses", "POST", { name: "HW6 verification course", description: "Before update", startDate: "2026-09-01", endDate: "2026-12-15" });
  courseId = created._id;
  assert.ok((await request("/api/users/current/courses")).some(course => course._id === courseId));
  await request(`/api/courses/${courseId}`, "PUT", { name: "HW6 updated course" });
  assert.equal((await request(`/api/courses/${courseId}`)).description, "Before update");
  const rawCourse = await mongoose.connection.db.collection("courses").findOne({ _id: courseId } as never);
  assert.ok(rawCourse.startDate instanceof Date); assert.ok(rawCourse.endDate instanceof Date);
  console.log("PASS 6.4.1: course list/by-ID/create/update, omitted fields retained, creator enrollment, BSON Date fields.");

  const module = await request(`/api/courses/${courseId}/modules`, "POST", { name: "HW6 module", description: "Preserved", lessons: [{ _id: "hw6-lesson", name: "Lesson" }] });
  moduleId = module._id;
  await request(`/api/modules/${moduleId}`, "PUT", { name: "HW6 updated module" });
  assert.ok(!(await request(`/api/courses/${courses[0]._id}/modules`)).some(item => item._id === moduleId));
  console.log("PASS 6.4.2: module creation/update, lessons and course foreign key, course isolation.");

  const assignment = await request(`/api/courses/${courseId}/assignments`, "POST", { title: "HW6 assignment", description: "Description", points: 87, dueDate: "2026-12-10", availableFrom: "2026-12-01", availableUntil: "2026-12-15", group: "QUIZZES", displayGradeAs: "Percentage", submissionType: "Online", entryOptions: ["wd-text-entry"], assignTo: "Everyone" });
  assignmentId = assignment._id;
  await request(`/api/assignments/${assignmentId}`, "PUT", { title: "HW6 updated assignment" });
  assert.ok(!(await request(`/api/courses/${courses[0]._id}/assignments`)).some(item => item._id === assignmentId));
  todoId = (await request("/lab6/todos", "POST", { title: "Linhao Jin persistence", completed: false }))._id;
  await request(`/lab6/todos/${todoId}`, "PUT", { completed: true });
  assert.ok((await request("/lab6/todos?completed=true")).some(todo => todo._id === todoId));

  await request(`/api/users/${userId}/courses/${courses[0]._id}`, "POST");
  await request(`/api/users/${userId}/courses/${courses[0]._id}`, "POST");
  assert.equal((await request(`/api/courses/${courses[0]._id}/users`)).filter(user => user._id === userId).length, 1);
  await request(`/api/users/${userId}/courses/${courses[0]._id}`, "DELETE");
  assert.ok(!(await request(`/api/courses/${courses[0]._id}/users`)).some(user => user._id === userId));
  console.log("PASS 6.4.3: enroll/list enrolled users/unenroll, no duplicate enrollment, per-course roster.");

  await stop(); await start();
  assert.equal((await request("/api/users/profile"))._id, userId);
  assert.equal((await request(`/api/courses/${courseId}`)).name, "HW6 updated course");
  const savedModule = (await request(`/api/courses/${courseId}/modules`))[0];
  assert.equal(savedModule.name, "HW6 updated module"); assert.equal(savedModule.description, "Preserved"); assert.equal(savedModule.lessons[0].name, "Lesson");
  const savedAssignment = (await request(`/api/courses/${courseId}/assignments`))[0];
  assert.equal(savedAssignment.title, "HW6 updated assignment"); assert.equal(savedAssignment.description, "Description"); assert.equal(savedAssignment.points, 87);
  assert.equal(savedAssignment.dueDate, "2026-12-10"); assert.equal(savedAssignment.availableFrom, "2026-12-01"); assert.equal(savedAssignment.availableUntil, "2026-12-15");
  assert.equal(savedAssignment.group, "QUIZZES"); assert.equal(savedAssignment.displayGradeAs, "Percentage"); assert.equal(savedAssignment.submissionType, "Online"); assert.deepEqual(savedAssignment.entryOptions, ["wd-text-entry"]); assert.equal(savedAssignment.assignTo, "Everyone");
  assert.equal((await request(`/lab6/todos/${todoId}`)).completed, true);
  console.log("PASS 6.4.4: assignment title/description/points/all dates/existing form options survive update and server restart.");
  console.log("PASS persistence: user session, courses, modules, lessons, assignments and completed todos survive a Node process restart.");

  await request(`/api/modules/${moduleId}`, "DELETE"); moduleId = "";
  assert.equal((await request(`/api/courses/${courseId}/modules`)).length, 0);
  await request(`/api/assignments/${assignmentId}`, "DELETE"); assignmentId = "";
  assert.equal((await request(`/api/courses/${courseId}/assignments`)).length, 0);
  await request(`/api/courses/${courseId}`, "DELETE");
  await request(`/api/courses/${courseId}`, "GET", undefined, 404);
  assert.ok(!(await request(`/api/users/${userId}/enrollments`)).some(enrollment => enrollment.course === courseId)); courseId = "";
  await request(`/lab6/todos/${todoId}`, "DELETE"); await request(`/lab6/todos/${todoId}`, "GET", undefined, 404); todoId = "";
  await request("/api/users/signout", "POST"); await request("/api/users/profile", "GET", undefined, 401);
  await request(`/api/users/${userId}`, "DELETE"); await request(`/api/users/${userId}`, "GET", undefined, 404); userId = "";
  console.log("PASS cleanup: module/assignment/todo/user deletion, course enrollment cleanup, signout, all verification records removed.");
} finally {
  if (server && server.exitCode === null) {
    for (const path of [moduleId && `/api/modules/${moduleId}`, assignmentId && `/api/assignments/${assignmentId}`, todoId && `/lab6/todos/${todoId}`, courseId && `/api/courses/${courseId}`, userId && `/api/users/${userId}`].filter(Boolean)) await request(path, "DELETE").catch(() => {});
  }
  await mongoose.disconnect(); await stop();
}
