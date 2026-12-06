import ModulesDao from "./dao";
export default function ModuleRoutes(app) {
  const dao = ModulesDao();
  app.get("/api/courses/:courseId/modules", async (req, res) => res.json(await dao.findModulesForCourse(req.params.courseId)));
  app.post("/api/courses/:courseId/modules", async (req, res) => res.json(await dao.createModule({ ...req.body, course: req.params.courseId })));
  app.put("/api/modules/:moduleId", async (req, res) => {
    const saved = await dao.updateModule(req.params.moduleId, req.body);
    if (!saved) return res.sendStatus(404);
    res.json(saved);
  });
  app.delete("/api/modules/:moduleId", async (req, res) => res.json(await dao.deleteModule(req.params.moduleId)));
}
