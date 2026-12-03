import CoursesDao from "./dao";
import EnrollmentsDao from "../Enrollments/dao";
import moduleModel from "../Modules/model";
import assignmentModel from "../Assignments/model";
export default function CourseRoutes(app) {
 const dao = CoursesDao(); const enrollments = EnrollmentsDao();
 app.get("/api/courses", async (req,res) => res.json(await dao.findAllCourses()));
 const create = async (req,res) => {
   if (req.path === "/api/users/current/courses" && !req.session.currentUser) return res.sendStatus(401);
   const course = await dao.createCourse(req.body);
   if (req.session.currentUser) await enrollments.enrollUserInCourse(req.session.currentUser._id, course._id);
   res.json(course);
 };
 app.post("/api/courses", create);
 app.post("/api/users/current/courses", create);
 app.put("/api/courses/:courseId", async (req,res) => {
   const saved = await dao.updateCourse(req.params.courseId, req.body);
   if (!saved) return res.sendStatus(404);
   res.json(saved);
 });
 app.delete("/api/courses/:courseId", async (req,res) => {
   const course = req.params.courseId;
   await Promise.all([enrollments.unenrollAllUsersFromCourse(course), moduleModel.deleteMany({course}), assignmentModel.deleteMany({course})]);
   res.json(await dao.deleteCourse(course));
 });
 app.get("/api/users/:userId/courses", async (req,res) => {
   const user = req.params.userId === "current" ? req.session.currentUser?._id : req.params.userId;
   if (!user) return res.sendStatus(401);
   res.json(await enrollments.findCoursesForUser(user));
 });
 app.get("/api/courses/:courseId/users", async (req,res) => res.json(await enrollments.findUsersForCourse(req.params.courseId)));
}
