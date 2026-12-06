import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function AssignmentsDao() {
  const findAssignmentsForCourse = (courseId: string) => model.find({ course: courseId });
  const createAssignment = (data) => model.create({ ...data, _id: uuidv4() });
  const updateAssignment = (id: string, data) => {
    const { _id, __v, ...updates } = data;
    return model.findByIdAndUpdate(id, { $set: updates }, { returnDocument: "after", runValidators: true });
  };
  const deleteAssignment = (id: string) => model.deleteOne({ _id: id });
  return { findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment };
}
