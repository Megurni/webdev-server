import { v4 as uuid } from "uuid";
import model from "./model";

export const quizFields = ["questions", "title", "description", "published", "quizType", "assignmentGroup", "shuffleAnswers", "timeLimit", "multipleAttempts", "attemptsAllowed", "showCorrectAnswers", "correctAnswersAt", "accessCode", "oneQuestionAtATime", "webcamRequired", "lockQuestionsAfterAnswering", "dueDate", "availableDate", "untilDate"];
export const editableFields = (data) => Object.fromEntries(quizFields.filter(key => data[key] !== undefined).map(key => [key, data[key]]));
export const findQuizzesForCourse = (course: string) => model.find({ course }).sort({ createdAt: 1 });
export const findQuiz = (course: string, _id: string) => model.findOne({ course, _id });
export const createQuiz = (course: string, data) => model.create({ ...editableFields(data), _id: uuid(), course, published: false });
export const updateQuiz = (course: string, _id: string, data) => model.findOneAndUpdate({ course, _id }, { $set: editableFields(data) }, { returnDocument: "after", runValidators: true });
export const deleteQuiz = (course: string, _id: string) => model.deleteOne({ course, _id });
