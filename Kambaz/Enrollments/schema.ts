import mongoose from "mongoose";
const schema = new mongoose.Schema({_id: String, user: {type: String, ref: "UserModel", required: true}, course: {type: String, ref: "CourseModel", required: true}, section: String, grade: Number, letterGrade: String, enrollmentDate: {type: Date, default: Date.now}, status: {type: String, enum: ["ENROLLED", "DROPPED", "COMPLETED"], default: "ENROLLED"}}, {collection: "enrollments", versionKey: false});
schema.index({user: 1, course: 1}, {unique: true});
export default schema;
