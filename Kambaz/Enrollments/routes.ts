import EnrollmentsDao from "./dao";
export default function EnrollmentRoutes(app, db) {
  const dao = EnrollmentsDao(db);
  const userId = (req) => req.params.userId === "current" ? req.session["currentUser"]?._id : req.params.userId;
  app.get("/api/users/:userId/enrollments", (req, res) => {
    const id = userId(req); if (!id) { res.sendStatus(401); return; }
    res.json(dao.findEnrollmentsForUser(id));
  });
  app.post("/api/users/:userId/courses/:courseId", (req, res) => {
    const id = userId(req); if (!id) { res.sendStatus(401); return; }
    res.json(dao.enrollUserInCourse(id, req.params.courseId));
  });
  app.delete("/api/users/:userId/courses/:courseId", (req, res) => {
    const id = userId(req); if (!id) { res.sendStatus(401); return; }
    dao.unenrollUserFromCourse(id, req.params.courseId); res.sendStatus(200);
  });
}
