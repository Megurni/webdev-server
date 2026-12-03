import model from "./model";
import {randomUUID} from "node:crypto";
export default function AssignmentsDao() {
 const findAssignmentsForCourse = (courseId) => model.find({course: courseId}).lean();
 const createAssignment = (data) => model.create({...data, _id: randomUUID()});
 const updateAssignment = (id, {_id, ...updates}) => model.findByIdAndUpdate(id, {$set: updates}, {returnDocument: "after", runValidators: true}).lean();
 const deleteAssignment = (id) => model.deleteOne({_id: id});
 return {findAssignmentsForCourse, createAssignment, updateAssignment, deleteAssignment};
}
