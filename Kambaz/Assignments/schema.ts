import mongoose from "mongoose";
const schema = new mongoose.Schema({_id: String, course: {type: String, ref: "CourseModel", required: true}, title: String, description: String, points: Number, dueDate: String, availableFrom: String, availableUntil: String}, {collection: "assignments", versionKey: false});

export default schema;
