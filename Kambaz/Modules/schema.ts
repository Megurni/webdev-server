import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String, name: String, description: String, course: String,
  lessons: [{ _id: String, name: String, description: String }],
}, { collection: "project_modules" });
export default schema;
