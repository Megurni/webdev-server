import mongoose from "mongoose";
const schema = new mongoose.Schema({_id: String, username: {type: String, required: true, unique: true}, password: {type: String, required: true, select: false}, firstName: String, lastName: String, email: String, dob: Date, role: {type: String, enum: ["STUDENT","TA","FACULTY","ADMIN","USER"], default: "USER"}, loginId: String, section: String, lastActivity: String, totalActivity: String}, {collection: "users", versionKey: false});

export default schema;
