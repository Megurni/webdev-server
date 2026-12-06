import model from "./model";
import { v4 as uuidv4 } from "uuid";
export default function CoursesDao() {
  const findAllCourses = () => model.find();
  const findCourseById = (courseId: string) => model.findById(courseId);
  const createCourse = (course) => model.create({ ...course, _id: uuidv4() });
  const updateCourse = (courseId: string, course) => {
    const { _id, __v, ...updates } = course;
    return model.findByIdAndUpdate(courseId, { $set: updates }, { returnDocument: "after", runValidators: true });
  };
  const deleteCourse = (courseId: string) => model.deleteOne({ _id: courseId });
  return { findAllCourses, findCourseById, createCourse, updateCourse, deleteCourse };
}
