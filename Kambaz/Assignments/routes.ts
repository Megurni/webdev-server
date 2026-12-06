import AssignmentsDao from "./dao";
export default function AssignmentRoutes(app) {
  const dao = AssignmentsDao();
  app.get("/api/courses/:courseId/assignments", async (req, res) => res.json(await dao.findAssignmentsForCourse(req.params.courseId)));
  app.post("/api/courses/:courseId/assignments", async (req, res) => res.json(await dao.createAssignment({ ...req.body, course: req.params.courseId })));
  app.put("/api/assignments/:assignmentId", async (req, res) => {
    const saved = await dao.updateAssignment(req.params.assignmentId, req.body);
    if (!saved) return res.sendStatus(404);
    res.json(saved);
  });
  app.delete("/api/assignments/:assignmentId", async (req, res) => res.json(await dao.deleteAssignment(req.params.assignmentId)));
}
