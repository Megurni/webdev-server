import mongoose from "mongoose";
import { v4 as uuid } from "uuid";
import { grade, studentQuestion } from "./questions";
const schema = new mongoose.Schema({
  _id: String, quiz: { type: String, index: true }, user: { type: String, index: true },
  used: { type: Number, default: 0 }, revision: { type: Number, default: 0 },
  active: { type: mongoose.Schema.Types.Mixed, default: null }, last: { type: mongoose.Schema.Types.Mixed, default: null },
}, { collection: "project_quizAttempts" });
export const attempts = mongoose.model("QuizAttemptModel", schema);
export function publicActive(active) {
  if (!active) return null;
  return { ...active, questions: active.questions.map(studentQuestion) };
}
export function publicLast(last, quiz, preview = false) {
  if (!last) return null;
  const show = preview || (quiz.showCorrectAnswers && (!quiz.correctAnswersAt || Date.now() >= Date.parse(quiz.correctAnswersAt)));
  return { ...last, results: last.results.map(({ correctAnswer, ...result }) => show ? { ...result, correctAnswer } : result) };
}
export async function stateFor(quiz: string, user: string) {
  const id = `${quiz}:${user}`;
  let state = await attempts.findById(id);
  if (!state) {
    try { state = await attempts.create({ _id: id, quiz, user }); }
    catch (error) { if (error.code !== 11000) throw error; state = await attempts.findById(id); }
  }
  if (state.active && Date.now() >= state.active.deadline) state = await finish(state);
  return state;
}
export async function finish(state) {
  const active = state.active;
  if (!active) return state;
  const last = { _id: active._id, startedAt: active.startedAt, submittedAt: new Date().toISOString(), ...grade(active.questions, active.answers) };
  const updated = await attempts.findOneAndUpdate({ _id: state._id, revision: state.revision }, { $set: { active: null, last }, $inc: { revision: 1 } }, { returnDocument: "after" });
  return updated ?? attempts.findById(state._id);
}
export function newActive(quiz, preview = false) {
  const questions = JSON.parse(JSON.stringify(quiz.questions));
  if (quiz.shuffleAnswers) for (const question of questions) {
    for (let i = (question.choices?.length ?? 0) - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [question.choices[i], question.choices[j]] = [question.choices[j], question.choices[i]];
    }
  }
  const timedDeadline = Date.now() + quiz.timeLimit * 60000;
  return { _id: uuid(), startedAt: new Date().toISOString(), deadline: !preview && quiz.untilDate ? Math.min(timedDeadline, Date.parse(quiz.untilDate)) : timedDeadline,
    questions, answers: {}, locked: [], oneQuestionAtATime: quiz.oneQuestionAtATime, lockQuestionsAfterAnswering: quiz.lockQuestionsAfterAnswering };
}
