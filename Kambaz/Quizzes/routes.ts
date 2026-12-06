import type { Express, Request, Response, NextFunction } from "express";
import * as dao from "./dao";
import courses from "../Courses/model";
import enrollments from "../Enrollments/model";
import { validateQuestions, totalPoints, grade, validAnswer } from "./questions";
import { attempts, stateFor, finish, newActive, publicActive, publicLast } from "./attempts";

const isFaculty = (req: Request) => ["FACULTY", "ADMIN"].includes(req.session.currentUser?.role);
const present = (quiz, req: Request) => {
  const result = quiz.toObject();
  const summary = { ...result, points: totalPoints(result.questions), questionCount: result.questions.length };
  if (!isFaculty(req)) { delete summary.accessCode; delete summary.questions; summary.requiresAccessCode = Boolean(result.accessCode); }
  return summary;
};

export default function QuizRoutes(app: Express) {
  const base = "/api/courses/:courseId/quizzes";
  const member = async (req: Request, res: Response, next: NextFunction) => {
    const user = req.session.currentUser;
    if (!user) return res.sendStatus(401);
    const courseId = String(req.params.courseId);
    if (!await courses.exists({ _id: courseId })) return res.sendStatus(404);
    if (!await enrollments.exists({ user: user._id, course: courseId })) return res.sendStatus(403);
    next();
  };
  const faculty = (req: Request, res: Response, next: NextFunction) => {
    if (!isFaculty(req)) return res.sendStatus(403);
    next();
  };
  const validDates = async (req: Request, res: Response, next: NextFunction) => {
    for (const key of ["dueDate", "availableDate", "untilDate", "correctAnswersAt"]) {
      const value = req.body[key];
      if (value !== undefined && value !== "" && (typeof value !== "string" || !Number.isFinite(Date.parse(value)))) return res.status(400).json({ message: "Enter valid quiz dates" });
    }
    if (req.body.questions !== undefined) {
      try { req.body.questions = validateQuestions(req.body.questions); }
      catch (error) { return res.status(400).json({ message: error.message }); }
    }
    const previous = req.params.quizId ? await dao.findQuiz(String(req.params.courseId), String(req.params.quizId)) : null;
    const dates = { ...(previous?.toObject() ?? {}), ...req.body };
    if (dates.availableDate && dates.untilDate && Date.parse(dates.availableDate) >= Date.parse(dates.untilDate)) return res.status(400).json({ message: "Until must be after the available date." });
    if (req.body.attemptsAllowed !== undefined && !Number.isInteger(req.body.attemptsAllowed)) return res.status(400).json({ message: "Attempts must be a whole number." });
    next();
  };
  app.get(base, member, async (req, res) => {
    const quizzes = await dao.findQuizzesForCourse(String(req.params.courseId));
    const states = isFaculty(req) ? [] : await attempts.find({ user: req.session.currentUser._id, quiz: { $in: quizzes.map(q => q._id) } });
    res.json(quizzes.filter(quiz => isFaculty(req) || quiz.published).map(quiz => ({ ...present(quiz, req), lastScore: states.find(a => a.quiz === quiz._id)?.last?.score ?? null })));
  });
  app.post(base, member, faculty, validDates, async (req, res) => res.status(201).json(present(await dao.createQuiz(String(req.params.courseId), req.body), req)));
  app.get(`${base}/:quizId`, member, async (req, res) => {
    const quiz = await dao.findQuiz(String(req.params.courseId), String(req.params.quizId));
    if (!quiz || (!isFaculty(req) && !quiz.published)) return res.sendStatus(404);
    res.json(present(quiz, req));
  });
  app.put(`${base}/:quizId`, member, faculty, validDates, async (req, res) => {
    const quiz = await dao.updateQuiz(String(req.params.courseId), String(req.params.quizId), req.body);
    if (!quiz) return res.sendStatus(404);
    res.json(present(quiz, req));
  });
  app.delete(`${base}/:quizId`, member, faculty, async (req, res) => {
    const result = await dao.deleteQuiz(String(req.params.courseId), String(req.params.quizId));
    if (!result.deletedCount) return res.sendStatus(404);
    await attempts.deleteMany({ quiz: String(req.params.quizId) });
    res.sendStatus(204);
  });
  const quizForRequest = async (req, res) => {
    const quiz = await dao.findQuiz(String(req.params.courseId), String(req.params.quizId));
    if (!quiz || (!isFaculty(req) && !quiz.published)) { res.sendStatus(404); return null; }
    return quiz;
  };
  const view = (state, quiz) => ({ active: publicActive(state.active), last: publicLast(state.last, quiz), attemptsUsed: state.used, attemptsAllowed: quiz.multipleAttempts ? quiz.attemptsAllowed : 1 });
  app.get(`${base}/:quizId/attempt`, member, async (req, res) => {
    const quiz = await quizForRequest(req, res); if (!quiz) return;
    const state = await stateFor(quiz._id, req.session.currentUser._id);
    res.json(view(state, quiz));
  });
  app.post(`${base}/:quizId/attempt`, member, async (req, res) => {
    if (isFaculty(req)) return res.status(403).json({ message: "Use Preview to try a quiz as faculty." });
    const quiz = await quizForRequest(req, res); if (!quiz) return;
    if (!quiz.questions.length) return res.status(400).json({ message: "This quiz does not have any questions yet." });
    if (quiz.availableDate && Date.now() < Date.parse(quiz.availableDate)) return res.status(403).json({ message: "This quiz is not available yet." });
    if (quiz.untilDate && Date.now() >= Date.parse(quiz.untilDate)) return res.status(403).json({ message: "This quiz is closed." });
    if (quiz.accessCode && req.body.accessCode !== quiz.accessCode) return res.status(403).json({ message: "Incorrect access code." });
    let state = await stateFor(quiz._id, req.session.currentUser._id);
    if (state.active) return res.json(view(state, quiz));
    if (state.used >= (quiz.multipleAttempts ? quiz.attemptsAllowed : 1)) return res.status(403).json({ message: "No attempts remaining." });
    const updated = await attempts.findOneAndUpdate({ _id: state._id, revision: state.revision, active: null }, { $set: { active: newActive(quiz) }, $inc: { used: 1, revision: 1 } }, { returnDocument: "after" });
    if (!updated) return res.status(409).json({ message: "An attempt changed in another tab. Reload to resume it." });
    res.json(view(updated, quiz));
  });
  app.put(`${base}/:quizId/attempt/answers`, member, async (req, res) => {
    const quiz = await quizForRequest(req, res); if (!quiz) return;
    const state = await stateFor(quiz._id, req.session.currentUser._id);
    if (!state.active) return res.status(409).json({ message: "This attempt has ended. Reload to view the result." });
    const { questionId, answer } = req.body;
    const active = JSON.parse(JSON.stringify(state.active));
    const question = active.questions.find(q => q._id === questionId);
    if (!question || !validAnswer(question, answer)) return res.status(400).json({ message: "Choose or enter a valid answer." });
    if (active.locked.includes(questionId)) return res.status(409).json({ message: "This answer is locked." });
    active.answers[questionId] = answer;
    if (active.lockQuestionsAfterAnswering) active.locked.push(questionId);
    const saved = await attempts.findOneAndUpdate({ _id: state._id, revision: state.revision }, { $set: { active }, $inc: { revision: 1 } }, { returnDocument: "after" });
    if (!saved) return res.status(409).json({ message: "Another tab updated this attempt. Reload before continuing." });
    res.json(view(saved, quiz));
  });
  app.post(`${base}/:quizId/attempt/submit`, member, async (req, res) => {
    const quiz = await quizForRequest(req, res); if (!quiz) return;
    const state = await stateFor(quiz._id, req.session.currentUser._id);
    const saved = state.active ? await finish(state) : state;
    res.json(view(saved, quiz));
  });
  app.post(`${base}/:quizId/preview`, member, faculty, async (req, res) => {
    const quiz = await quizForRequest(req, res); if (!quiz) return;
    // Preview has the same answer UI but does not create or consume a student attempt.
    const active = newActive(quiz, true);
    res.json({ active: publicActive(active), last: null, attemptsUsed: 0, attemptsAllowed: 1 });
  });
  app.post(`${base}/:quizId/preview/grade`, member, faculty, async (req, res) => {
    const quiz = await quizForRequest(req, res); if (!quiz) return;
    res.json({ _id: "preview", submittedAt: new Date().toISOString(), ...grade(quiz.questions, req.body.answers ?? {}) });
  });
}
