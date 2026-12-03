import EnrollmentsDao from "./dao";
export default function EnrollmentRoutes(app) {
  const dao = EnrollmentsDao();
  const userId = (req) => req.params.userId === "current" ? req.session["currentUser"]?._id : req.params.userId;
  app.get("/api/users/:userId/enrollments", async (req, res) => {
    const id = userId(req); if (!id) { res.sendStatus(401); return; }
    res.json(await dao.findEnrollmentsForUser(id));
  });
  app.post("/api/users/:userId/courses/:courseId", async (req, res) => {
    const id = userId(req); if (!id) { res.sendStatus(401); return; }
    res.json(await dao.enrollUserInCourse(id, req.params.courseId));
  });
  app.delete("/api/users/:userId/courses/:courseId", async (req, res) => {
    const id = userId(req); if (!id) { res.sendStatus(401); return; }
    await dao.unenrollUserFromCourse(id, req.params.courseId); res.sendStatus(200);
  });
}
