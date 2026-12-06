import mongoose from "mongoose";
import { v4 as uuid } from "uuid";
export const questionSchema = new mongoose.Schema({
  _id: { type: String, default: uuid },
  type: { type: String, enum: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_BLANK"], required: true },
  title: { type: String, required: true, trim: true },
  text: { type: String, required: true },
  points: { type: Number, min: 0, required: true },
  choices: [{ _id: { type: String, default: uuid }, text: { type: String, required: true } }],
  correctChoice: String,
  correctBoolean: Boolean,
  acceptedAnswers: [String],
});
export function validateQuestions(questions: unknown) {
  if (!Array.isArray(questions) || questions.length > 200) throw new Error("Provide at most 200 questions.");
  const ids = new Set<string>();
  return questions.map(q => {
    const _id = typeof q._id === "string" && q._id ? q._id : uuid();
    if (ids.has(_id)) throw new Error("Question identifiers must be unique.");
    ids.add(_id);
    if (!q.title?.trim() || !q.text?.trim() || !Number.isFinite(q.points) || q.points < 0) throw new Error("Each question needs a title, question text and nonnegative points.");
    const base = { _id, title: q.title.trim(), text: q.text, points: q.points, type: q.type };
    if (q.type === "MULTIPLE_CHOICE") {
      const choices = (q.choices ?? []).map(c => ({ _id: c._id || uuid(), text: String(c.text ?? "").trim() }));
      if (choices.length < 2 || choices.some(c => !c.text) || new Set(choices.map(c => c._id)).size !== choices.length || !choices.some(c => c._id === q.correctChoice)) throw new Error("Multiple choice needs at least two choices and one correct answer.");
      return { ...base, choices, correctChoice: q.correctChoice };
    }
    if (q.type === "TRUE_FALSE") {
      if (typeof q.correctBoolean !== "boolean") throw new Error("Choose True or False as the correct answer.");
      return { ...base, correctBoolean: q.correctBoolean };
    }
    if (q.type === "FILL_BLANK") {
      const acceptedAnswers = (q.acceptedAnswers ?? []).map(a => String(a).trim()).filter(Boolean);
      if (!acceptedAnswers.length) throw new Error("Provide at least one accepted answer.");
      return { ...base, acceptedAnswers };
    }
    throw new Error("Choose a supported question type.");
  });
}
export const totalPoints = (questions) => questions.reduce((sum, q) => sum + q.points, 0);
export function studentQuestion(q) {
  return { _id: q._id, type: q.type, title: q.title, text: q.text, points: q.points, choices: q.choices ?? [] };
}
export function grade(questions, answers) {
  const results = questions.map(q => {
    const answer = answers[q._id];
    const correct = q.type === "MULTIPLE_CHOICE" ? answer === q.correctChoice : q.type === "TRUE_FALSE" ? answer === q.correctBoolean : typeof answer === "string" && q.acceptedAnswers.some(a => a.trim().toLocaleLowerCase() === answer.trim().toLocaleLowerCase());
    return { ...studentQuestion(q), answer: answer ?? null, correct, earned: correct ? q.points : 0,
      correctAnswer: q.type === "MULTIPLE_CHOICE" ? q.correctChoice : q.type === "TRUE_FALSE" ? q.correctBoolean : q.acceptedAnswers };
  });
  return { score: results.reduce((sum, q) => sum + q.earned, 0), points: totalPoints(questions), results };
}
export function validAnswer(q, answer) {
  return q.type === "MULTIPLE_CHOICE" ? q.choices.some(c => c._id === answer) : q.type === "TRUE_FALSE" ? typeof answer === "boolean" : typeof answer === "string" && answer.length <= 10000;
}
