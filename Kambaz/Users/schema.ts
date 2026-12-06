import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String,
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  firstName: String, lastName: String, email: String, dob: Date,
  role: { type: String, enum: ["STUDENT", "FACULTY", "ADMIN", "USER", "TA"], default: "USER" },
  loginId: String, section: String, lastActivity: Date, totalActivity: String,
}, { collection: "project_users" });
export default schema;
