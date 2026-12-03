import mongoose from "mongoose";
const schema = new mongoose.Schema({_id: String, name: {type: String, required: true}, number: String, credits: Number, description: String, image: String, startDate: String, endDate: String, department: String}, {collection: "courses", versionKey: false});

export default schema;
