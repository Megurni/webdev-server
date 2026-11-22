import UsersDao from "./dao";
export default function UserRoutes(app, db) {
const dao = UsersDao(db);
const signin = (req, res) => {
  const { username, password } = req.body;
  const currentUser = dao.findUserByCredentials(username, password);
  if (currentUser) {
    req.session["currentUser"] = currentUser;
    res.json(currentUser);
  } else {
    res.status(401).json({ message: "Unable to login. Try again later." });
  }
};
const signup = (req, res) => {
  const user = dao.findUserByUsername(req.body.username);
  if (user) {
    res.status(400).json({ message: "Username already in use" });
    return;
  }
  const currentUser = dao.createUser(req.body);
  req.session["currentUser"] = currentUser;
  res.json(currentUser);
};
const profile = (req, res) => {
  const currentUser = req.session["currentUser"];
  if (!currentUser) {
    res.sendStatus(401);
    return;
  }
  res.json(currentUser);
};
const signout = (req, res) => {
  req.session.destroy(() => {});
  res.sendStatus(200);
};
const updateUser = (req, res) => {
  const userId = req.params.userId;
  const userUpdates = req.body;
  dao.updateUser(userId, userUpdates);
  const currentUser = dao.findUserById(userId);
  if (req.session["currentUser"]?._id === userId) req.session["currentUser"] = currentUser;
  res.json(currentUser);
};

app.post("/api/users/signin", signin);
app.post("/api/users/signup", signup);
app.get("/api/users/profile", profile);
app.post("/api/users/signout", signout);
app.put("/api/users/:userId", updateUser);
}
