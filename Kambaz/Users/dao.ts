import model from "./model";
import {randomUUID} from "node:crypto";
export default function UsersDao() {
  const findAllUsers = (role?: string, name?: string) => {
    const query: Record<string, unknown> = {};
    if (role) query.role = role;
    if (name) {
      const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [{firstName: {$regex: escaped, $options: "i"}}, {lastName: {$regex: escaped, $options: "i"}}];
    }
    return model.find(query).lean();
  };
  const findUserById = (id) => model.findById(id).lean();
  const findUserByUsername = (username) => model.findOne({username}).lean();
  const findUserByCredentials = (username, password) => model.findOne({username, password}).lean();
  const createUser = (user) => model.create({...user, _id: randomUUID()});
  const updateUser = (id, {_id, ...updates}) => model.findByIdAndUpdate(id, {$set: updates}, {returnDocument: "after", runValidators: true}).lean();
  const deleteUser = (id) => model.deleteOne({_id: id});
  return {findAllUsers, findUserById, findUserByUsername, findUserByCredentials, createUser, updateUser, deleteUser};
}
