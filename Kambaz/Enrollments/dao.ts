import model from "./model";
export default function EnrollmentsDao() {
  const findEnrollmentsForUser = (user: string) => model.find({ user });
  const findCoursesForUser = async (user: string) => {
    const enrollments = await model.find({ user }).populate("course");
    return enrollments.map(enrollment => enrollment.course).filter(Boolean);
  };
  const findUsersForCourse = async (course: string) => {
    const enrollments = await model.find({ course }).populate("user");
    return enrollments.map(enrollment => enrollment.user).filter(Boolean);
  };
  const enrollUserInCourse = (user: string, course: string) => model.findOneAndUpdate(
    { user, course }, { $setOnInsert: { _id: `${user}-${course}`, user, course } },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
  const unenrollUserFromCourse = (user: string, course: string) => model.deleteMany({ user, course });
  const unenrollAllUsersFromCourse = (course: string) => model.deleteMany({ course });
  return { findEnrollmentsForUser, findCoursesForUser, findUsersForCourse, enrollUserInCourse, unenrollUserFromCourse, unenrollAllUsersFromCourse };
}
