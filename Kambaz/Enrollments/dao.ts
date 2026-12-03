import model from "./model";
export default function EnrollmentsDao() {
 const findEnrollmentsForUser = (user) => model.find({user}).lean();
 const findCoursesForUser = async (user) => (await model.find({user}).populate("course")).map(e => e.course).filter(Boolean);
 const findUsersForCourse = async (course) => (await model.find({course}).populate("user")).map(e => e.user).filter(Boolean);
 const enrollUserInCourse = (user, course) => model.findOneAndUpdate({user, course}, {$setOnInsert: {_id: `${user}-${course}`, user, course}}, {upsert: true, returnDocument: "after", runValidators: true});
 const unenrollUserFromCourse = (user, course) => model.deleteMany({user, course});
 const unenrollAllUsersFromCourse = (course) => model.deleteMany({course});
 return {findEnrollmentsForUser, findCoursesForUser, findUsersForCourse, enrollUserInCourse, unenrollUserFromCourse, unenrollAllUsersFromCourse};
}
