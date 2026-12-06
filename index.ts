import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import MongoStore from "connect-mongo";
import cors from "cors";
import session, { type SessionOptions } from "express-session";
import Hello from "./Hello";
import Lab5 from "./Lab5";
import Lab6 from "./Lab6";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
import EnrollmentRoutes from "./Kambaz/Enrollments/routes";
import QuizRoutes from "./Kambaz/Quizzes/routes";
import { authorization } from "./Kambaz/authorization";
const connectionString = process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/kambaz";
const production = process.env.SERVER_ENV === "production";
if (production && !process.env.SESSION_SECRET) throw new Error("SESSION_SECRET is required in production");
await mongoose.connect(connectionString, { serverSelectionTimeoutMS: 10000 });
const app = express();
if (production) app.set("trust proxy", 1);
app.use(cors({ credentials: true, origin: process.env.CLIENT_URL || "http://localhost:3000" }));
const sessionOptions: SessionOptions = {
  secret: process.env.SESSION_SECRET || "kambaz", resave: false, saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: connectionString, collectionName: "project_sessions" }),
};
if (production) {
  sessionOptions.proxy = true;
  sessionOptions.cookie = { sameSite: "none", secure: true };
}
app.use(session(sessionOptions));
app.use(express.json());
Hello(app);
Lab5(app);
Lab6(app);
app.use("/api", authorization);
UserRoutes(app);
CourseRoutes(app);
ModuleRoutes(app);
AssignmentRoutes(app);
EnrollmentRoutes(app);
QuizRoutes(app);
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === 11000) return res.status(400).json({ message: "Duplicate value already exists" });
  if (error.name === "ValidationError" || error.name === "CastError" || error.name === "SyntaxError") return res.status(400).json({ message: "Invalid document fields" });
  console.error(error.name, error.message);
  res.status(500).json({ message: "Database operation failed" });
});
app.listen(process.env.PORT || 4000, () => console.log(`Kambaz MongoDB server listening on ${process.env.PORT || 4000}`));
