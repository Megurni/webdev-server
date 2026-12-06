import mongoose from "mongoose";
const schema = new mongoose.Schema({
  _id: String, title: { type: String, required: true }, completed: { type: Boolean, default: false },
}, { collection: "project_todos" });
export default schema;
