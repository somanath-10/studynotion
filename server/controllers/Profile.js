const Profile = require("../models/Profile");
const User = require("../models/User");
const Course = require("../models/Course");
const CourseProgress = require("../models/CourseProgress");
const RatingAndReview = require("../models/RatingAndReview");
const { uploadImageToCloudinary, isImage } = require("../utils/imageUploader");
const { convertSecondsToDuration } = require("../utils/secToDuration");
const { courseContent, duration, lessons } = require("../utils/courseContent");

const fail = (res, status, message) => res.status(status).json({ success: false, message });

exports.updateProfile = async (req, res) => {
    const { firstName, lastName, gender, dateOfBirth, about, contactNumber } = req.body;
    if (![firstName, lastName].every((name) => typeof name === "string" && name.trim()) ||
        ![gender, dateOfBirth, about].every((value) => value === undefined || typeof value === "string") ||
        (contactNumber && !/^\d{7,15}$/.test(String(contactNumber)))) {
        return fail(res, 400, "Check your name and profile details");
    }

    try {
        const user = await User.findById(req.user.id).populate("additionalDetails");
        if (!user) return fail(res, 404, "Account not found");
        const profileUpdates = { gender, dateOfBirth, about, contactNumber: contactNumber ?? null };
        const profile = user.additionalDetails;
        if (profile) {
            profile.set(profileUpdates);
            await profile.save();
        } else {
            user.additionalDetails = await Profile.create(profileUpdates);
        }
        user.set({ firstName, lastName });
        await user.save();
        return res.json({ success: true, userDetails: user, profileDetails: user.additionalDetails });
    } catch {
        return fail(res, 500, "Unable to update the profile");
    }
};

exports.deleteAccount = async (req, res) => {
    const userId = req.user.id;
    try {
        const user = await User.findById(userId);
        if (!user) return fail(res, 404, "Account not found");

        const reviews = await RatingAndReview.find({ user: userId }).select("_id");
        await Promise.all([
            Course.updateMany({ studentsEnrolled: userId }, { $pull: { studentsEnrolled: userId } }),
            Course.updateMany({ ratingAndreviews: { $in: reviews.map((review) => review._id) } },
                { $pull: { ratingAndreviews: { $in: reviews.map((review) => review._id) } } }),
            CourseProgress.deleteMany({ userId }),
        ]);
        await RatingAndReview.deleteMany({ user: userId });
        await Profile.deleteOne({ _id: user.additionalDetails });
        await User.deleteOne({ _id: userId });
        return res.json({ success: true, message: "Account deleted" });
    } catch {
        return fail(res, 500, "Unable to delete the account");
    }
};

exports.getAllUserDetails = async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate("additionalDetails");
        if (!user) return fail(res, 404, "Account not found");
        return res.json({ success: true, data: user });
    } catch {
        return fail(res, 500, "Unable to load the profile");
    }
};

exports.updateDisplayPicture = async (req, res) => {
    const picture = req.files?.displayPicture;
    if (!isImage(picture)) return fail(res, 400, "Choose a JPEG, PNG, WebP, or GIF image");

    try {
        const image = await uploadImageToCloudinary(picture, process.env.FOLDER_NAME, 1000);
        const user = await User.findByIdAndUpdate(req.user.id, { image: image.secure_url }, { new: true })
            .populate("additionalDetails");
        if (!user) return fail(res, 404, "Account not found");
        return res.json({ success: true, data: user });
    } catch {
        return fail(res, 500, "Unable to update your profile picture");
    }
};

exports.getEnrolledCourses = async (req, res) => {
    const userId = req.user.id;
    try {
        const courses = await Course.find({ studentsEnrolled: userId }).select("-studentsEnrolled").populate(courseContent());
        const progress = await CourseProgress.find({ userId, courseID: { $in: courses.map((course) => course._id) } });
        const completedByCourse = new Map();
        for (const entry of progress) {
            const courseId = String(entry.courseID);
            const completed = completedByCourse.get(courseId) ?? new Set();
            entry.completedVideos.forEach((id) => completed.add(String(id)));
            completedByCourse.set(courseId, completed);
        }
        const data = courses.map((course) => {
            const courseLessons = lessons(course);
            const completed = completedByCourse.get(course.id);
            const count = courseLessons.filter((lesson) => completed?.has(String(lesson._id))).length;
            return {
                ...course.toObject(),
                totalDuration: convertSecondsToDuration(duration(course)),
                progressPercentage: courseLessons.length ? Math.round(count * 10000 / courseLessons.length) / 100 : 0,
            };
        });
        return res.json({ success: true, data });
    } catch {
        return fail(res, 500, "Unable to load your courses");
    }
};

exports.instructorDashboard = async (req, res) => {
    try {
        const courses = await Course.find({ instructor: req.user.id });
        const stats = courses.map(({ _id, courseName, courseDescription, studentsEnrolled, price }) => {
            const totalStudentsEnrolled = new Set(studentsEnrolled.map(String)).size;
            return { _id, courseName, courseDescription, totalStudentsEnrolled, totalAmountGenerated: totalStudentsEnrolled * price };
        });
        return res.json({ success: true, courses: stats });
    } catch {
        return fail(res, 500, "Unable to load instructor statistics");
    }
};
