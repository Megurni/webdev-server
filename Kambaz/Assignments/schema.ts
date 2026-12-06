import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String, course: String, title: String, description: String, points: Number,
  dueDate: String, availableFrom: String, availableUntil: String,
  group: String, displayGradeAs: String, submissionType: String,
  entryOptions: [String], assignTo: String,
}, { collection: "project_assignments" });
export default schema;
