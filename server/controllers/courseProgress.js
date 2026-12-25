const { createHash } = require("node:crypto");
const { isObjectIdOrHexString, Types } = require("mongoose");
const Course = require("../models/Course");
const Section = require("../models/Section");
const SubSection = require("../models/SubSection");
const CourseProgress = require("../models/CourseProgress");

async function enrolledLecture(userId, courseId, subsectionId) {
    const course = await Course.findOne({ _id: courseId, studentsEnrolled: userId }).select("courseContent");
    if (!course) return false;
    const section = await Section.exists({
        _id: { $in: course.courseContent },
        subSection: subsectionId,
    });
    return section && await SubSection.exists({ _id: subsectionId });
}

async function saveCourseProgress(userId, courseId, update) {
    const filter = { courseID: courseId, userId };
    const existing = await CourseProgress.findOne(filter).sort("_id").select("_id");
    if (existing) {
        await CourseProgress.updateOne({ _id: existing._id }, update);
        return;
    }

    // Concurrent first completions use the same record.
    const key = createHash("sha256").update(`${courseId.toLowerCase()}:${userId}`).digest("hex").slice(0, 24);
    const idFilter = { _id: new Types.ObjectId(key), ...filter };
    try {
        await CourseProgress.updateOne(idFilter, update, { upsert: true });
    } catch (error) {
        if (error.code !== 11000) throw error;
        const retried = await CourseProgress.updateOne(idFilter, update);
        if (!retried.matchedCount) throw error;
    }
}

exports.updateCourseProgress = async (req, res) => {
    const { courseId, subsectionId } = req.body;
    const userId = req.user.id;
    if (![courseId, subsectionId].every(isObjectIdOrHexString)) {
        return res.status(400).json({ success: false, message: "Provide valid course and lecture IDs" });
    }

    try {
        if (!await enrolledLecture(userId, courseId, subsectionId)) {
            return res.status(404).json({ success: false, message: "Lecture not found in your enrolled course" });
        }

        await saveCourseProgress(userId, courseId, { $addToSet: { completedVideos: subsectionId } });
        return res.json({ success: true, message: "Lecture marked complete" });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to save course progress" });
    }
};
