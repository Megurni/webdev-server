import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String,
  course: { type: String, ref: "CourseModel" },
  user: { type: String, ref: "UserModel" },
  grade: Number, letterGrade: String, enrollmentDate: Date,
  status: { type: String, enum: ["ENROLLED", "DROPPED", "COMPLETED"], default: "ENROLLED" },
}, { collection: "project_enrollments" });
schema.index({ user: 1, course: 1 }, { unique: true });
export default schema;
