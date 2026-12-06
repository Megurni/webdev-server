import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String, createdBy: String, name: String, number: String, credits: Number,
  description: String, image: String, startDate: Date, endDate: Date, department: String,
}, { collection: "project_courses" });
export default schema;
