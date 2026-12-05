import mongoose from "mongoose";
const schema = new mongoose.Schema({_id: String, course: {type: String, ref: "CourseModel", required: true}, title: String, description: String, points: Number, dueDate: String, availableFrom: String, availableUntil: String, group: String, displayGradeAs: String, submissionType: String, entryOptions: [String], assignTo: String, notes: String}, {collection: "assignments", versionKey: false});

export default schema;
