import UsersDao from "./dao";
import enrollmentModel from "../Enrollments/model";
const publicUser = (user) => {const value = user.toObject ? user.toObject() : {...user}; delete value.password; return value;};
export default function UserRoutes(app) {
  const dao = UsersDao();
  app.post("/api/users/signin", async (req, res) => {
    const user = await dao.findUserByCredentials(req.body.username, req.body.password);
    if (!user) return res.status(401).json({message: "Invalid username or password"});
    req.session.currentUser = user;
    res.json(user);
  });
  app.post("/api/users/signup", async (req, res) => {
    if (await dao.findUserByUsername(req.body.username)) return res.status(400).json({message: "Username already in use"});
    const user = publicUser(await dao.createUser(req.body));
    req.session.currentUser = user;
    res.json(user);
  });
  app.get("/api/users/profile", async (req, res) => {
    if (!req.session.currentUser) return res.sendStatus(401);
    const user = await dao.findUserById(req.session.currentUser._id);
    if (!user) return res.sendStatus(401);
    req.session.currentUser = user;
    res.json(user);
  });
  app.post("/api/users/signout", (req, res, next) => req.session.destroy((error) => error ? next(error) : res.sendStatus(200)));
  app.get("/api/users", async (req, res) => res.json(await dao.findAllUsers(req.query.role, req.query.name)));
  app.post("/api/users", async (req, res) => res.json(publicUser(await dao.createUser(req.body))));
  app.get("/api/users/:userId", async (req, res) => {
    const user = await dao.findUserById(req.params.userId);
    if (!user) return res.sendStatus(404);
    res.json(user);
  });
  app.put("/api/users/:userId", async (req, res) => {
    const user = await dao.updateUser(req.params.userId, req.body);
    if (!user) return res.sendStatus(404);
    if (req.session.currentUser?._id === req.params.userId) req.session.currentUser = user;
    res.json(user);
  });
  app.delete("/api/users/:userId", async (req, res) => {
    await enrollmentModel.deleteMany({user: req.params.userId});
    const status = await dao.deleteUser(req.params.userId);
    if (req.session.currentUser?._id === req.params.userId) req.session.currentUser = null;
    res.json(status);
  });
}
