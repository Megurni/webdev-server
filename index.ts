import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import session, {type SessionOptions} from "express-session";
import MongoStore from "connect-mongo";
import Hello from "./Hello";
import Lab5 from "./Lab5";
import Lab6 from "./Lab6";
import UserRoutes from "./Kambaz/Users/routes";
import CourseRoutes from "./Kambaz/Courses/routes";
import ModuleRoutes from "./Kambaz/Modules/routes";
import AssignmentRoutes from "./Kambaz/Assignments/routes";
import EnrollmentRoutes from "./Kambaz/Enrollments/routes";
const connectionString = process.env.DATABASE_CONNECTION_STRING || "mongodb://127.0.0.1:27017/kambaz";
await mongoose.connect(connectionString, {serverSelectionTimeoutMS: 10000});
const app = express();
const production = process.env.SERVER_ENV === "production";
if (production && !process.env.SESSION_SECRET) throw new Error("SESSION_SECRET is required in production");
if (production) app.set("trust proxy", 1);
const origins = (process.env.CLIENT_URL || "http://localhost:3000").split(",").map(value => value.trim());
app.use(cors({credentials: true, origin: origins}));
app.use(express.json());
const options: SessionOptions = {
 secret: process.env.SESSION_SECRET || "local-kambaz-development", resave: false, saveUninitialized: false,
 store: MongoStore.create({mongoUrl: connectionString, collectionName: "sessions"}),
 cookie: {httpOnly: true, sameSite: production ? "none" : "lax", secure: production, maxAge: 7 * 24 * 60 * 60 * 1000},
};
app.use(session(options));
Hello(app); Lab5(app); Lab6(app);
UserRoutes(app); CourseRoutes(app); ModuleRoutes(app); AssignmentRoutes(app); EnrollmentRoutes(app);
app.use((error, req, res, next) => {
 if (res.headersSent) return next(error);
 if (error.code === 11000) return res.status(400).json({message: "Duplicate value already exists"});
 if (error.name === "ValidationError" || error.name === "CastError") return res.status(400).json({message: "Invalid document fields"});
 console.error(error.name, error.message);
 res.status(500).json({message: "Database operation failed"});
});
app.listen(process.env.PORT || 4000, () => console.log(`Kambaz MongoDB server listening on ${process.env.PORT || 4000}`));
