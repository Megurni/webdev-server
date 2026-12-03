import model from "./model";
import {randomUUID} from "node:crypto";
export default function ModulesDao() {
 const findModulesForCourse = (courseId) => model.find({course: courseId}).lean();
 const createModule = (data) => model.create({...data, _id: randomUUID()});
 const updateModule = (id, {_id, ...updates}) => model.findByIdAndUpdate(id, {$set: updates}, {returnDocument: "after", runValidators: true}).lean();
 const deleteModule = (id) => model.deleteOne({_id: id});
 return {findModulesForCourse, createModule, updateModule, deleteModule};
}
