import UsersDao from "./dao";
import enrollmentModel from "../Enrollments/model";
const publicUser = (user) => {
  const value = user.toObject ? user.toObject() : { ...user };
  delete value.password;
  return value;
};
export default function UserRoutes(app) {
  const dao = UsersDao();
  app.post("/api/users/signin", async (req, res) => {
    const user = await dao.findUserByCredentials(req.body.username, req.body.password);
    if (!user) return res.status(401).json({ message: "Unable to login. Try again later." });
    req.session.currentUser = publicUser(user);
    res.json(req.session.currentUser);
  });
  app.post("/api/users/signup", async (req, res) => {
    if (await dao.findUserByUsername(req.body.username)) return res.status(400).json({ message: "Username already taken" });
    if (!["STUDENT", "FACULTY"].includes(req.body.role ?? "STUDENT")) return res.status(400).json({ message: "Choose Student or Faculty." });
    if (!req.body.username?.trim() || !req.body.password) return res.status(400).json({ message: "Username and password are required." });
    const user = publicUser(await dao.createUser({ username: req.body.username.trim(), password: req.body.password, firstName: req.body.firstName, lastName: req.body.lastName, role: req.body.role ?? "STUDENT" }));
    req.session.currentUser = user;
    res.json(user);
  });
  app.get("/api/users/profile", async (req, res) => {
    if (!req.session.currentUser) return res.sendStatus(401);
    const user = await dao.findUserById(req.session.currentUser._id);
    if (!user) return res.sendStatus(401);
    req.session.currentUser = publicUser(user);
    res.json(user);
  });
  app.post("/api/users/signout", (req, res, next) => {
    req.session.destroy((error) => error ? next(error) : res.sendStatus(200));
  });
  app.get("/api/users", async (req, res) => {
    const { role, name } = req.query;
    if (role) return res.json(await dao.findUsersByRole(role));
    if (name) return res.json(await dao.findUsersByPartialName(name));
    res.json(await dao.findAllUsers());
  });
  app.get("/api/users/:userId", async (req, res) => {
    const user = await dao.findUserById(req.params.userId);
    if (!user) return res.sendStatus(404);
    res.json(user);
  });
  app.post("/api/users", async (req, res) => res.json(publicUser(await dao.createUser(req.body))));
  app.put("/api/users/:userId", async (req, res) => {
    const user = await dao.updateUser(req.params.userId, req.body);
    if (!user) return res.sendStatus(404);
    if (req.session.currentUser?._id === req.params.userId) req.session.currentUser = publicUser(user);
    res.json(user);
  });
  app.delete("/api/users/:userId", async (req, res) => {
    await enrollmentModel.deleteMany({ user: req.params.userId });
    const status = await dao.deleteUser(req.params.userId);
    if (req.session.currentUser?._id === req.params.userId) req.session.currentUser = null;
    res.json(status);
  });
}
