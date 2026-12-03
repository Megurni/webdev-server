import "dotenv/config";
import mongoose from "mongoose";
import data from "../Kambaz/Database";
import Users from "../Kambaz/Users/model";
import Courses from "../Kambaz/Courses/model";
import Modules from "../Kambaz/Modules/model";
import Assignments from "../Kambaz/Assignments/model";
import Enrollments from "../Kambaz/Enrollments/model";
await mongoose.connect(process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/kambaz");
try {
 for (const [name, model] of Object.entries({users: Users, courses: Courses, modules: Modules, assignments: Assignments, enrollments: Enrollments})) {
  // Insert missing sample records only. Existing work and edits are preserved.
  const rows = data[name].map(row => name === "enrollments" ? {...row, _id: `${row.user}-${row.course}`} : row);
  await (model as mongoose.Model<any>).bulkWrite(rows.map(row => ({updateOne: {filter: {_id: row._id}, update: {$setOnInsert: row}, upsert: true}})));
  await model.init();
  console.log(`${name}: ${await model.countDocuments()} documents`);
 }
} finally {await mongoose.disconnect();}
