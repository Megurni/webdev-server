import users from "./Users/model";
import courses from "./Courses/model";
import modules from "./Modules/model";
import assignments from "./Assignments/model";
import enrollments from "./Enrollments/model";
export const facultyRole = user => ["FACULTY", "ADMIN"].includes(user?.role);
export async function authorization(req, res, next) {
  const current = req.session.currentUser;
  if (current) {
    const fresh = await users.findById(current._id);
    req.session.currentUser = fresh ? fresh.toObject() : null;
  }
  const user = req.session.currentUser;
  const path = req.path;
  const publicRoute = ["/users/signin", "/users/signup"].includes(path) || (req.method === "GET" && path === "/courses");
  if (publicRoute) return next();
  if (!user) return res.sendStatus(401);
  const admin = user.role === "ADMIN";
  if (path === "/users" && !admin) return res.sendStatus(403);
  const singleUser = path.match(/^\/users\/([^/]+)$/);
  if (singleUser && !["profile", "signout"].includes(singleUser[1])) {
    if (!admin && singleUser[1] !== user._id) return res.sendStatus(403);
    if (!admin && req.method !== "GET" && req.method !== "PUT") return res.sendStatus(403);
    if (!admin && req.method === "PUT") {
      const allowed = ["firstName", "lastName", "dob", "email"];
      req.body = Object.fromEntries(allowed.filter(k => req.body[k] !== undefined).map(k => [k, req.body[k]]));
    }
  }
  const userResource = path.match(/^\/users\/([^/]+)\/(courses|enrollments)(?:\/([^/]+))?$/);
  if (userResource && userResource[1] !== "current" && userResource[1] !== user._id && !admin) return res.sendStatus(403);
  if (userResource?.[3] && req.method !== "GET") {
    if (!await courses.exists({ _id: userResource[3] })) return res.sendStatus(404);
    if (user.role !== "STUDENT" && !admin) return res.sendStatus(403);
  }
  if (req.method === "POST" && ["/courses", "/users/current/courses"].includes(path)) {
    if (!facultyRole(user)) return res.sendStatus(403);
    req.body.createdBy = user._id;
  }
  let courseId = path.match(/^\/courses\/([^/]+)/)?.[1];
  if (!courseId && req.method !== "GET") {
    const moduleId = path.match(/^\/modules\/([^/]+)/)?.[1];
    const assignmentId = path.match(/^\/assignments\/([^/]+)/)?.[1];
    const entity = moduleId ? await modules.findById(moduleId) : assignmentId ? await assignments.findById(assignmentId) : null;
    if ((moduleId || assignmentId) && !entity) return res.sendStatus(404);
    courseId = entity?.course;
  }
  if (courseId && req.method === "GET" && !await enrollments.exists({ user: user._id, course: courseId })) return res.sendStatus(403);
  // Quiz routes apply their own membership and faculty checks; course ownership is still required to write.
  if (courseId && req.method !== "GET" && !/\/attempt(?:\/|$)|\/preview(?:\/|$)/.test(path)) {
    const course = await courses.findById(courseId);
    if (!course) return res.sendStatus(404);
    if (!facultyRole(user) || (!admin && course.createdBy !== user._id)) return res.sendStatus(403);
    if (req.body) { delete req.body.createdBy; delete req.body.course; }
  }
  next();
}
