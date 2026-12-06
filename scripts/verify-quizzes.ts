import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import mongoose from "mongoose";

// A separate, disposable local database keeps the submitted HW6 records untouched.
const uri = `mongodb://127.0.0.1:27017/quizzes_verify_${Date.now()}`;
const base = "http://localhost:4107";
let server: ReturnType<typeof spawn>;
const cookies: Record<string, string> = {};
async function request(actor: string, path: string, method = "GET", body?: unknown, expected = 200) {
  const response = await fetch(base + path, { method, headers: { "Content-Type": "application/json", ...(cookies[actor] ? { Cookie: cookies[actor] } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  assert.equal(response.status, expected, `${actor}: ${method} ${path}: ${await response.clone().text()}`);
  const cookie = response.headers.get("set-cookie");
  if (cookie) cookies[actor] = cookie.split(";")[0];
  const text = await response.text();
  try { return JSON.parse(text); } catch { return text; }
}
async function start() {
  server = spawn(process.execPath, ["--import", "tsx", "index.ts"], { env: { ...process.env, PORT: "4107", SERVER_ENV: "development", DATABASE_CONNECTION_STRING: uri, SESSION_SECRET: "quizzes-local-verification" }, stdio: ["ignore", "pipe", "pipe"] });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Verification server did not start")), 15000);
    let errors = "";
    server.stderr.on("data", data => { errors += data; });
    server.stdout.on("data", data => { if (String(data).includes("listening")) { clearTimeout(timer); resolve(); } });
    server.once("exit", code => { clearTimeout(timer); reject(new Error(`Server exited ${code}: ${errors}`)); });
  });
}
async function stop() {
  if (server && server.exitCode === null) { const exited = once(server, "exit"); server.kill("SIGTERM"); await exited; }
}
try {
  await start();
  await mongoose.connect(uri);
  const faculty = await request("faculty", "/api/users/signup", "POST", { username: "quiz-faculty", password: "test-only", role: "FACULTY" });
  const student = await request("student", "/api/users/signup", "POST", { username: "quiz-student", password: "test-only", role: "STUDENT" });
  await request("outsider", "/api/users/signup", "POST", { username: "quiz-outsider", password: "test-only", role: "FACULTY" });
  const course = await request("faculty", "/api/users/current/courses", "POST", { name: "Quiz verification course" });
  const other = await request("faculty", "/api/users/current/courses", "POST", { name: "Other course" });
  const path = `/api/courses/${course._id}/quizzes`;
  await request("student", `/api/users/${student._id}/courses/${course._id}`, "POST");
  await request("anonymous", path, "GET", undefined, 401);
  await request("outsider", path, "GET", undefined, 403);
  await request("student", path, "POST", {}, 403);
  assert.deepEqual(await request("faculty", path), []);
  const quiz = await request("faculty", path, "POST", { title: "First quiz", published: true, course: other._id }, 201);
  assert.equal(quiz.published, false); assert.equal(quiz.course, course._id);
  assert.equal(quiz.quizType, "Graded Quiz"); assert.equal(quiz.timeLimit, 20); assert.equal(quiz.attemptsAllowed, 1);
  assert.equal(quiz.shuffleAnswers, true); assert.equal(quiz.oneQuestionAtATime, true); assert.equal(quiz.webcamRequired, false);
  assert.deepEqual(await request("student", path), []);
  await request("student", `${path}/${quiz._id}`, "GET", undefined, 404);
  assert.deepEqual(await request("faculty", `/api/courses/${other._id}/quizzes`), []);
  await request("faculty", `/api/courses/${other._id}/quizzes/${quiz._id}`, "GET", undefined, 404);
  await request("faculty", `${path}/${quiz._id}`, "PUT", { quizType: "invalid" }, 400);
  await request("faculty", `${path}/${quiz._id}`, "PUT", { timeLimit: -1 }, 400);
  await request("faculty", `${path}/${quiz._id}`, "PUT", { dueDate: "invalid" }, 400);
  console.log("PASS default values, empty lists, session/role/membership checks, unpublished privacy, course isolation, invalid fields.");
  const saved = await request("faculty", `${path}/${quiz._id}`, "PUT", {
    title: "Saved quiz", description: "<b>Saved</b> description", published: true, timeLimit: 30,
    multipleAttempts: true, attemptsAllowed: 3, accessCode: "private-passcode", availableDate: "2026-12-01T09:00", untilDate: "2026-12-31T23:59",
    dueDate: "2026-12-20T12:00", course: other._id, points: 999, questionCount: 99,
  });
  assert.equal(saved.course, course._id); assert.equal(saved.points, 0); assert.equal(saved.questionCount, 0);
  const visible = await request("student", `${path}/${quiz._id}`);
  assert.equal(visible.title, "Saved quiz"); assert.ok(!("accessCode" in visible));
  assert.ok(!("accessCode" in (await request("student", path))[0]));
  await request("student", `${path}/${quiz._id}`, "PUT", { title: "Changed by student" }, 403);
  await request("student", `${path}/${quiz._id}`, "DELETE", undefined, 403);
  await request("outsider", `${path}/${quiz._id}`, "PUT", { title: "Changed by outsider" }, 403);
  await stop(); await start();
  assert.equal((await request("faculty", "/api/users/profile"))._id, faculty._id);
  const restored = await request("faculty", `${path}/${quiz._id}`);
  assert.equal(restored.title, "Saved quiz"); assert.equal(restored.description, "<b>Saved</b> description");
  assert.equal(restored.attemptsAllowed, 3); assert.equal(restored.accessCode, "private-passcode");
  assert.equal(restored.dueDate, "2026-12-20T12:00");
  const questions = [
    { _id: "mc", title: "Choice", text: "Pick B", type: "MULTIPLE_CHOICE", points: 4, choices: [{ _id: "a", text: "A" }, { _id: "b", text: "B" }], correctChoice: "b" },
    { _id: "tf", title: "Boolean", text: "True?", type: "TRUE_FALSE", points: 3, correctBoolean: true },
    { _id: "blank", title: "Blank", text: "Name the database", type: "FILL_BLANK", points: 5, acceptedAnswers: ["MongoDB", "mongo"] },
  ];
  const quizPath = `${path}/${quiz._id}`;
  const configured = await request("faculty", quizPath, "PUT", { questions, multipleAttempts: true, attemptsAllowed: 2, lockQuestionsAfterAnswering: true, showCorrectAnswers: false, availableDate: "", untilDate: "" });
  assert.equal(configured.points, 12); assert.equal(configured.questionCount, 3);
  await request("faculty", quizPath, "PUT", { questions: [{ ...questions[0], correctChoice: "missing" }] }, 400);
  const publicQuiz = await request("student", quizPath); assert.ok(!publicQuiz.questions);
  await request("student", `${quizPath}/attempt`, "POST", { accessCode: "wrong" }, 403);
  let attempt = await request("student", `${quizPath}/attempt`, "POST", { accessCode: "private-passcode" });
  assert.equal(attempt.attemptsUsed, 1);
  assert.ok(attempt.active.questions.every(q => !q.correctChoice && !q.acceptedAnswers && q.correctBoolean === undefined));
  assert.equal((await request("student", `${quizPath}/attempt`, "POST", { accessCode: "private-passcode" })).active._id, attempt.active._id);
  await request("student", `${quizPath}/attempt/answers`, "PUT", { questionId: "mc", answer: "b" });
  await request("student", `${quizPath}/attempt/answers`, "PUT", { questionId: "mc", answer: "a" }, 409);
  await request("student", `${quizPath}/attempt/answers`, "PUT", { questionId: "tf", answer: false });
  await request("student", `${quizPath}/attempt/answers`, "PUT", { questionId: "blank", answer: "  mOnGoDb " });
  await stop(); await start();
  attempt = await request("student", `${quizPath}/attempt`);
  assert.equal(attempt.active.answers.mc, "b"); assert.ok(attempt.active.locked.includes("mc"));
  const result = await request("student", `${quizPath}/attempt/submit`, "POST", { score: 999 });
  assert.equal(result.last.score, 9); assert.equal(result.last.points, 12); assert.equal(result.active, null);
  assert.ok(result.last.results.every(q => q.correctAnswer === undefined));
  await request("student", `${quizPath}/attempt/answers`, "PUT", { questionId: "tf", answer: true }, 409);
  await request("faculty", quizPath, "PUT", { showCorrectAnswers: true });
  assert.equal((await request("student", `${quizPath}/attempt`)).last.results[0].correctAnswer, "b");
  const student2 = await request("student2", "/api/users/signup", "POST", { username: "quiz-student2", password: "test-only", role: "STUDENT" });
  await request("student2", `/api/users/${student2._id}/courses/${course._id}`, "POST");
  assert.equal((await request("student2", `${quizPath}/attempt`)).last, null);
  const restarted = await request("student", `${quizPath}/attempt`, "POST", { accessCode: "private-passcode" });
  assert.equal(restarted.attemptsUsed, 2);
  await mongoose.connection.db.collection("project_quizAttempts").updateOne({ _id: `${quiz._id}:${student._id}` } as never, { $set: { "active.deadline": Date.now() - 1 } });
  const expired = await request("student", `${quizPath}/attempt`);
  assert.equal(expired.active, null); assert.equal(expired.last.score, 0);
  await request("student", `${quizPath}/attempt`, "POST", { accessCode: "private-passcode" }, 403);
  const beforePreview = await mongoose.connection.db.collection("project_quizAttempts").countDocuments();
  await request("faculty", `${quizPath}/preview`, "POST", {});
  assert.equal((await request("faculty", `${quizPath}/preview/grade`, "POST", { answers: { mc: "b", tf: true, blank: "mongo" } })).score, 12);
  assert.equal(await mongoose.connection.db.collection("project_quizAttempts").countDocuments(), beforePreview);
  await request("student", `${quizPath}/preview`, "POST", {}, 403);
  await request("faculty", quizPath, "PUT", { availableDate: "2999-01-01T00:00" });
  await request("student2", `${quizPath}/attempt`, "POST", { accessCode: "private-passcode" }, 403);
  await request("faculty", quizPath, "PUT", { availableDate: "", untilDate: "2000-01-01T00:00" });
  await request("student2", `${quizPath}/attempt`, "POST", { accessCode: "private-passcode" }, 403);
  await request("student", `/api/users/${student._id}`, "PUT", { role: "ADMIN", username: "hacked" });
  assert.equal((await request("student", "/api/users/profile")).role, "STUDENT");
  await request("student", "/api/users/current/courses", "POST", { name: "Not allowed" }, 403);
  await request("student", `/api/courses/${course._id}`, "PUT", { name: "Not allowed" }, 403);
  const rawUser = await mongoose.connection.db.collection("project_users").findOne({ _id: student._id } as never);
  assert.ok(rawUser.password.startsWith("scrypt$"));
  await request("student", "/api/users/signout", "POST");
  await request("student", "/api/users/signin", "POST", { username: "quiz-student", password: "test-only" });
  console.log("PASS three question types, computed totals, server grading, locked answers, persistent active attempts, deadlines, attempt limits, preview, separate students and authorization.");
  await request("faculty", `${path}/${quiz._id}`, "PUT", { published: false });
  assert.deepEqual(await request("student", path), []);
  await request("faculty", `${path}/${quiz._id}`, "DELETE", undefined, 204);
  await request("faculty", `${path}/${quiz._id}`, "GET", undefined, 404);
  assert.deepEqual(await request("faculty", path), []);
  console.log("PASS metadata persistence across restart, independent sessions, publish/unpublish, protected access code, student write rejection and deletion.");
} finally {
  await stop();
  if (mongoose.connection.readyState === 1) { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); }
}
