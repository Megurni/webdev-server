import mongoose from "mongoose";
import { questionSchema } from "./questions";

const schema = new mongoose.Schema({
  _id: String,
  questions: { type: [questionSchema], default: [] },
  course: { type: String, required: true, index: true },
  title: { type: String, required: true, trim: true, default: "Unnamed Quiz" },
  description: { type: String, default: "" },
  published: { type: Boolean, default: false },
  quizType: { type: String, enum: ["Graded Quiz", "Practice Quiz", "Graded Survey", "Ungraded Survey"], default: "Graded Quiz" },
  assignmentGroup: { type: String, enum: ["Quizzes", "Exams", "Assignments", "Project"], default: "Quizzes" },
  shuffleAnswers: { type: Boolean, default: true },
  timeLimit: { type: Number, min: 1, default: 20 },
  multipleAttempts: { type: Boolean, default: false },
  attemptsAllowed: { type: Number, min: 1, default: 1 },
  showCorrectAnswers: { type: Boolean, default: true },
  correctAnswersAt: { type: String, default: "" },
  accessCode: { type: String, default: "" },
  oneQuestionAtATime: { type: Boolean, default: true },
  webcamRequired: { type: Boolean, default: false },
  lockQuestionsAfterAnswering: { type: Boolean, default: false },
  dueDate: { type: String, default: "" },
  availableDate: { type: String, default: "" },
  untilDate: { type: String, default: "" },
}, { collection: "project_quizzes", timestamps: true });

export default schema;
