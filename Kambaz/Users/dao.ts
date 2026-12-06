import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function UsersDao() {
  const findAllUsers = () => model.find();
  const findUserById = (userId: string) => model.findById(userId);
  const findUserByUsername = (username: string) => model.findOne({ username });
  const findUserByCredentials = (username: string, password: string) => model.findOne({ username, password });
  const findUsersByRole = (role) => model.find({ role });
  const findUsersByPartialName = (partialName: string) => {
    const regex = new RegExp(partialName, "i");
    return model.find({ $or: [{ firstName: { $regex: regex } }, { lastName: { $regex: regex } }] });
  };
  const createUser = (user) => model.create({ ...user, _id: uuidv4() });
  const updateUser = (userId: string, user) => {
    const { _id, __v, ...updates } = user;
    return model.findByIdAndUpdate(userId, { $set: updates }, { returnDocument: "after", runValidators: true });
  };
  const deleteUser = (userId: string) => model.deleteOne({ _id: userId });
  return { findAllUsers, findUserById, findUserByUsername, findUserByCredentials,
    findUsersByRole, findUsersByPartialName, createUser, updateUser, deleteUser };
}
