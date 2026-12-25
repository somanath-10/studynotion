const { createHash } = require("node:crypto");
const { isObjectIdOrHexString, Types } = require("mongoose");
const RatingAndReview = require("../models/RatingAndReview");
const Course = require("../models/Course");
const { publicCourse } = require("../utils/courseContent");

exports.createRating = async (req, res) => {
    const { courseId, review, rating } = req.body;
    const userId = req.user.id;
    if (!isObjectIdOrHexString(courseId) || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof review !== "string" || !review.trim() || review.length > 2000) {
        return res.status(400).json({ success: false, message: "Enter a rating from 1 to 5 and a review" });
    }

    try {
        if (!(await Course.exists({ _id: courseId, studentsEnrolled: userId }))) {
            return res.status(403).json({ success: false, message: "Only enrolled students can review this course" });
        }
        const filter = { course: courseId, user: userId };
        let entry = await RatingAndReview.findOne(filter).select("_id");
        if (entry) {
            // Repair a reference if a previous attempt saved the review but failed to link it.
            await Course.updateOne({ _id: courseId }, { $addToSet: { ratingAndreviews: entry._id } });
            return res.status(409).json({ success: false, message: "You already reviewed this course" });
        }

        const key = createHash("sha256").update(`review:${courseId.toLowerCase()}:${userId}`).digest("hex").slice(0, 24);
        entry = await RatingAndReview.create({ _id: new Types.ObjectId(key), ...filter, rating, review: review.trim() });
        await Course.updateOne({ _id: courseId }, { $addToSet: { ratingAndreviews: entry._id } });
        return res.status(201).json({ success: true, message: "Review added" });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "You already reviewed this course" });
        }
        return res.status(500).json({ success: false, message: "Unable to add the review" });
    }
};

exports.getAverageRating = async (req, res) => {
    const courseId = req.query.courseId ?? req.body.courseId;
    if (!isObjectIdOrHexString(courseId)) {
        return res.status(400).json({ success: false, message: "Invalid course ID" });
    }
    try {
        const [result] = await RatingAndReview.aggregate([
            { $match: { course: new Types.ObjectId(courseId) } },
            { $group: { _id: null, averageRating: { $avg: "$rating" } } },
        ]);
        return res.json({ success: true, averageRating: result?.averageRating ?? 0 });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to load the average rating" });
    }
};

exports.getAllRating = async (_req, res) => {
    try {
        const reviews = await RatingAndReview.find().sort({ rating: -1 })
            .populate({ path: "user", select: "firstName lastName image" })
            .populate({ path: "course", select: "courseName", match: publicCourse });
        return res.json({ success: true, data: reviews.filter((entry) => entry.user && entry.course) });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to load reviews" });
    }
};
