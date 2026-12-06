import CoursesDao from "./dao";
import quizModel from "../Quizzes/model";
import { attempts } from "../Quizzes/attempts";
import moduleModel from "../Modules/model";
import assignmentModel from "../Assignments/model";
import EnrollmentsDao from "../Enrollments/dao";
export default function CourseRoutes(app) {
  const dao = CoursesDao();
  const enrollmentsDao = EnrollmentsDao();
  app.get("/api/courses", async (req, res) => res.json(await dao.findAllCourses()));
  app.get("/api/courses/:courseId", async (req, res) => {
    const course = await dao.findCourseById(req.params.courseId);
    if (!course) return res.sendStatus(404);
    res.json(course);
  });
  const createCourse = async (req, res) => {
    const currentUser = req.session.currentUser;
    if (req.path === "/api/users/current/courses" && !currentUser) return res.sendStatus(401);
    const course = await dao.createCourse(req.body);
    if (currentUser) await enrollmentsDao.enrollUserInCourse(currentUser._id, course._id);
    res.json(course);
  };
  app.post("/api/courses", createCourse);
  app.post("/api/users/current/courses", createCourse);
  app.put("/api/courses/:courseId", async (req, res) => {
    const saved = await dao.updateCourse(req.params.courseId, req.body);
    if (!saved) return res.sendStatus(404);
    res.json(saved);
  });
  app.delete("/api/courses/:courseId", async (req, res) => {
    const quizzes = await quizModel.find({ course: req.params.courseId }).select("_id");
    await attempts.deleteMany({ quiz: { $in: quizzes.map(q => q._id) } });
    await quizModel.deleteMany({ course: req.params.courseId });
    await moduleModel.deleteMany({ course: req.params.courseId });
    await assignmentModel.deleteMany({ course: req.params.courseId });
    await enrollmentsDao.unenrollAllUsersFromCourse(req.params.courseId);
    res.json(await dao.deleteCourse(req.params.courseId));
  });
  app.get("/api/users/:userId/courses", async (req, res) => {
    const userId = req.params.userId === "current" ? req.session.currentUser?._id : req.params.userId;
    if (!userId) return res.sendStatus(401);
    const rows = await enrollmentsDao.findCoursesForUser(userId);
    const user = req.session.currentUser;
    res.json(user.role === "FACULTY" ? rows.filter((course: any) => course.createdBy === user._id) : rows);
  });
  app.get("/api/courses/:courseId/users", async (req, res) => res.json(await enrollmentsDao.findUsersForCourse(req.params.courseId)));
}
