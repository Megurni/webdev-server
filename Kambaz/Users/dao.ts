import { v4 as uuidv4 } from "uuid";
export default function UsersDao(db) {
  const findUserByCredentials = (username, password) => db.users.find((u) => u.username === username && u.password === password);
  const findUserByUsername = (username) => db.users.find((u) => u.username === username);
  const findUserById = (userId) => db.users.find((u) => u._id === userId);
  const createUser = (user) => {
    const newUser = { ...user, _id: uuidv4() };
    db.users = [...db.users, newUser]; return newUser;
  };
  const updateUser = (userId, user) => { db.users = db.users.map((u) => u._id === userId ? user : u); };
  return { findUserByCredentials, findUserByUsername, findUserById, createUser, updateUser };
}
