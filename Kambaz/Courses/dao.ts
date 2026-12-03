import model from "./model";
import {randomUUID} from "node:crypto";
export default function CoursesDao() {
 const findAllCourses = () => model.find({}).lean();
 const createCourse = (data) => model.create({...data, _id: randomUUID()});
 const updateCourse = (id, {_id, ...updates}) => model.findByIdAndUpdate(id, {$set: updates}, {returnDocument: "after", runValidators: true}).lean();
 const deleteCourse = (id) => model.deleteOne({_id: id});
 return {findAllCourses, createCourse, updateCourse, deleteCourse};
}
