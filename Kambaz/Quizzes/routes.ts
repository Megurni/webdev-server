import type { Express, Request, Response, NextFunction } from "express";
import * as dao from "./dao";
import courses from "../Courses/model";
import enrollments from "../Enrollments/model";

const isFaculty = (req: Request) => ["FACULTY", "ADMIN"].includes(req.session.currentUser?.role);
const present = (quiz, req: Request) => {
  const result = quiz.toObject();
  // Question totals are zero until the question editor is implemented.
  const summary = { ...result, points: 0, questionCount: 0 };
  if (!isFaculty(req)) delete summary.accessCode;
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
  const validDates = (req: Request, res: Response, next: NextFunction) => {
    for (const key of ["dueDate", "availableDate", "untilDate", "correctAnswersAt"]) {
      const value = req.body[key];
      if (value !== undefined && value !== "" && (typeof value !== "string" || !Number.isFinite(Date.parse(value)))) return res.status(400).json({ message: "Enter valid quiz dates" });
    }
    next();
  };
  app.get(base, member, async (req, res) => {
    const quizzes = await dao.findQuizzesForCourse(String(req.params.courseId));
    res.json(quizzes.filter(quiz => isFaculty(req) || quiz.published).map(quiz => present(quiz, req)));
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
    res.sendStatus(204);
  });
}
