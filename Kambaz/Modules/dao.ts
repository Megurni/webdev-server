import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function ModulesDao() {
  const findModulesForCourse = (courseId: string) => model.find({ course: courseId });
  const createModule = (data) => model.create({ ...data, _id: uuidv4() });
  const updateModule = (id: string, data) => {
    const { _id, __v, ...updates } = data;
    return model.findByIdAndUpdate(id, { $set: updates }, { returnDocument: "after", runValidators: true });
  };
  const deleteModule = (id: string) => model.deleteOne({ _id: id });
  return { findModulesForCourse, createModule, updateModule, deleteModule };
}
