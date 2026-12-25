const publicCourse = { status: { $in: ["Published", null] } };
const publicInstructor = {
    path: "instructor",
    select: "firstName lastName image additionalDetails",
    populate: { path: "additionalDetails", select: "about" },
};

const courseContent = (includeVideo = false) => ({
    path: "courseContent",
    populate: { path: "subSection", select: includeVideo ? undefined : "-videoUrl" },
});

const lessons = (course) => course.courseContent.filter(Boolean).flatMap((section) => section.subSection.filter(Boolean));
const duration = (course) => lessons(course).reduce((total, lesson) => total + (Number(lesson.timeDuration) || 0), 0);

module.exports = { publicCourse, publicInstructor, courseContent, lessons, duration };
