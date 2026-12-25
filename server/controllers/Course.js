const { isObjectIdOrHexString } = require("mongoose");
const Course = require("../models/Course");
const Category = require("../models/Category");
const User = require("../models/User");
const CourseProgress = require("../models/CourseProgress");
const { uploadImageToCloudinary, isImage } = require("../utils/imageUploader");
const { convertSecondsToDuration } = require("../utils/secToDuration");
const { publicCourse, publicInstructor, courseContent, lessons, duration } = require("../utils/courseContent");
const Section = require("../models/Section");
const SubSection = require("../models/SubSection");
const PaymentOrder = require("../models/PaymentOrder");

function readCourseFields(body) {
    const updates = {};
    for (const key of ["courseName", "courseDescription", "whatYouWillLearn", "price", "category", "status", "tag", "instructions"]) {
        if (body[key] === undefined) continue;
        updates[key] = ["tag", "instructions"].includes(key) && typeof body[key] === "string"
            ? JSON.parse(body[key])
            : body[key];
    }

    for (const key of ["courseName", "courseDescription", "whatYouWillLearn"]) {
        if (key in updates && (typeof updates[key] !== "string" || !updates[key].trim())) {
            throw new Error("Enter the course name, description, and learning outcomes");
        }
    }
    for (const key of ["tag", "instructions"]) {
        if (key in updates && (!Array.isArray(updates[key]) || !updates[key].every((value) => typeof value === "string"))) {
            throw new Error("Provide valid course tags and instructions");
        }
    }
    if ("category" in updates && !isObjectIdOrHexString(updates.category)) throw new Error("Choose a valid category");
    if ("status" in updates && !["Draft", "Published"].includes(updates.status)) throw new Error("Choose a valid course status");
    if ("price" in updates) {
        const price = Number(updates.price);
        if (!["string", "number"].includes(typeof updates.price) || !Number.isFinite(price) ||
            price < 1 || !Number.isSafeInteger(Math.round(price * 100)) ||
            Math.abs(price * 100 - Math.round(price * 100)) > 0.000001) {
            throw new Error("Enter a price of at least ₹1 with up to two decimal places");
        }
        updates.price = price;
    }
    return updates;
}

function fail(res, status, message) {
    return res.status(status).json({ success: false, message });
}

exports.createCourse = async (req, res) => {
    let fields;
    try {
        fields = readCourseFields(req.body);
    } catch (error) {
        return fail(res, 400, error instanceof SyntaxError ? "Provide valid course tags and instructions" : error.message);
    }

    const thumbnail = req.files?.thumbnailImage;
    if (!isImage(thumbnail) || !fields.courseName || !fields.courseDescription ||
        !fields.whatYouWillLearn || !fields.category || fields.price === undefined) {
        return fail(res, 400, "Provide all course details and an image");
    }
    if (fields.status === "Published") return fail(res, 400, "Add a lecture before publishing");

    try {
        if (!(await Category.exists({ _id: fields.category }))) return fail(res, 400, "Category not found");
        const image = await uploadImageToCloudinary(thumbnail, process.env.FOLDER_NAME);
        const course = await Course.create({
            ...fields, status: "Draft", instructor: req.user.id, thumbnail: image.secure_url,
        });
        try {
            await Promise.all([
                User.updateOne({ _id: req.user.id }, { $addToSet: { courses: course._id } }),
                Category.updateOne({ _id: course.category }, { $addToSet: { course: course._id } }),
            ]);
        } catch {
            // The course itself is the source for the instructor dashboard and catalog.
            console.error("Course saved, but its related references could not be updated");
        }
        return res.status(201).json({ success: true, data: course });
    } catch {
        return fail(res, 500, "Unable to create the course");
    }
};

exports.editCourse = async (req, res) => {
    let fields;
    try {
        fields = readCourseFields(req.body);
    } catch (error) {
        return fail(res, 400, error instanceof SyntaxError ? "Provide valid course tags and instructions" : error.message);
    }

    try {
        const course = await Course.findOne({ _id: req.body.courseId, instructor: req.user.id });
        if (!course) return fail(res, 404, "Course not found");
        const oldCategory = String(course.category);
        if (fields.category && !(await Category.exists({ _id: fields.category }))) {
            return fail(res, 400, "Category not found");
        }
        if (fields.status === "Published") {
            await course.populate(courseContent());
            if (!lessons(course).length) return fail(res, 400, "Add a lecture before publishing");
        }
        const thumbnail = req.files?.thumbnailImage;
        if (thumbnail) {
            if (!isImage(thumbnail)) return fail(res, 400, "Choose a valid image");
            const image = await uploadImageToCloudinary(thumbnail, process.env.FOLDER_NAME);
            course.thumbnail = image.secure_url;
        }

        course.set(fields);
        await course.save();
        if (fields.category && fields.category !== oldCategory) {
            await Promise.all([
                Category.updateMany({ _id: { $ne: fields.category }, course: course._id }, { $pull: { course: course._id } }),
                Category.updateOne({ _id: fields.category }, { $addToSet: { course: course._id } }),
            ]).catch(() => console.error("Course category references could not be updated"));
        }
        await course.populate([publicInstructor, "category", "ratingAndreviews", courseContent(true)]);
        return res.json({ success: true, data: course });
    } catch {
        return fail(res, 500, "Unable to update the course");
    }
};

exports.getAllCourses = async (_req, res) => {
    try {
        const courses = await Course.find(publicCourse).select("-studentsEnrolled").populate(publicInstructor);
        return res.json({ success: true, data: courses });
    } catch {
        return fail(res, 500, "Unable to list courses");
    }
};

exports.getFullCourseDetails = async (req, res) => {
    const { courseId } = req.body;
    if (!isObjectIdOrHexString(courseId)) return fail(res, 400, "Invalid course ID");

    try {
        const { id, role } = req.user;
        if (role !== "Instructor" && role !== "Student") return fail(res, 403, "Access denied");
        const access = role === "Instructor" ? { instructor: id } : { studentsEnrolled: id };
        const course = await Course.findOne({ _id: courseId, ...access })
            .populate([publicInstructor, "category", "ratingAndreviews", courseContent(true)]);
        if (!course) return fail(res, 404, "Course not found or unavailable to this account");

        const lessonIds = new Set(lessons(course).map((lesson) => String(lesson._id)));
        const progress = role === "Student" ? await CourseProgress.find({ courseID: courseId, userId: id }) : [];
        const completedVideos = [...new Set(progress.flatMap((entry) => entry.completedVideos.map(String)))]
            .filter((videoId) => lessonIds.has(videoId));
        return res.json({
            success: true,
            data: { courseDetails: course, totalDuration: convertSecondsToDuration(duration(course)), completedVideos },
        });
    } catch {
        return fail(res, 500, "Unable to load the course");
    }
};

exports.getInstructorCourses = async (req, res) => {
    try {
        const courses = await Course.find({ instructor: req.user.id }).sort({ createdAt: -1 }).populate(courseContent());
        return res.json({
            success: true,
            data: courses.map((course) => ({ ...course.toObject(), totalDuration: convertSecondsToDuration(duration(course)) })),
        });
    } catch {
        return fail(res, 500, "Unable to load instructor courses");
    }
};

exports.deleteCourse = async (req, res) => {
    try {
        const { courseId } = req.body;
        const ownership = { _id: courseId, instructor: req.user.id };
        const course = await Course.findOne(ownership).select("status studentsEnrolled courseContent");
        if (!course) return fail(res, 404, "Course not found");
        if (course.status !== "Draft" || course.studentsEnrolled.length || await PaymentOrder.exists({ courses: courseId })) {
            return fail(res, 409, "Only drafts without students or checkout orders can be deleted");
        }
        const deleted = await Course.findOneAndDelete({ ...ownership, status: "Draft", studentsEnrolled: { $size: 0 } });
        if (!deleted) return fail(res, 409, "Course availability changed. Refresh and try again.");
        const sections = await Section.find({ _id: { $in: deleted.courseContent } }).select("subSection");
        await Promise.all([
            SubSection.deleteMany({ _id: { $in: sections.flatMap((section) => section.subSection) } }),
            Section.deleteMany({ _id: { $in: deleted.courseContent } }),
            Category.updateMany({ course: courseId }, { $pull: { course: courseId } }),
            User.updateOne({ _id: req.user.id }, { $pull: { courses: courseId } }),
            CourseProgress.deleteMany({ courseID: courseId }),
        ]);
        return res.json({ success: true, message: "Course deleted" });
    } catch {
        return fail(res, 500, "Unable to delete the course");
    }
};

exports.getCourseDetails = async (req, res) => {
    const { courseId } = req.body;
    if (!isObjectIdOrHexString(courseId)) return fail(res, 400, "Invalid course ID");

    try {
        const course = await Course.findOne({ _id: courseId, ...publicCourse })
            .populate([publicInstructor, "category", "ratingAndreviews", courseContent()]);
        if (!course) return fail(res, 404, "Course not found");
        const { studentsEnrolled, ...courseDetails } = course.toObject();
        return res.json({
            success: true,
            data: {
                courseDetails: { ...courseDetails, enrollmentCount: studentsEnrolled.length },
                totalDuration: convertSecondsToDuration(duration(course)),
            },
        });
    } catch {
        return fail(res, 500, "Unable to load course details");
    }
};
