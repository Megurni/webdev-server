import model from "./model";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
const hashPassword = (password: string) => { const salt = randomBytes(16).toString("hex"); return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`; };
const matchesPassword = (password: string, stored: string) => {
  if (!stored?.startsWith("scrypt$")) return false;
  const [, salt, hash] = stored.split("$");
  const actual = scryptSync(password, salt, 64), expected = Buffer.from(hash, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};
import { v4 as uuidv4 } from "uuid";
export default function UsersDao() {
  const findAllUsers = () => model.find();
  const findUserById = (userId: string) => model.findById(userId);
  const findUserByUsername = (username: string) => model.findOne({ username });
  const findUserByCredentials = async (username: string, password: string) => {
    if (typeof username !== "string" || typeof password !== "string") return null;
    const user = await model.findOne({ username }).select("+password");
    return user && matchesPassword(password, user.password) ? user : null;
  };
  const findUsersByRole = (role) => model.find({ role });
  const findUsersByPartialName = (partialName: string) => {
    const regex = new RegExp(partialName, "i");
    return model.find({ $or: [{ firstName: { $regex: regex } }, { lastName: { $regex: regex } }] });
  };
  const createUser = (user) => model.create({ ...user, password: hashPassword(user.password), _id: uuidv4() });
  const updateUser = (userId: string, user) => {
    const { _id, __v, username, password, ...updates } = user;
    if (password) updates.password = hashPassword(password);
    return model.findByIdAndUpdate(userId, { $set: updates }, { returnDocument: "after", runValidators: true });
  };
  const deleteUser = (userId: string) => model.deleteOne({ _id: userId });
  return { findAllUsers, findUserById, findUserByUsername, findUserByCredentials,
    findUsersByRole, findUsersByPartialName, createUser, updateUser, deleteUser };
}
