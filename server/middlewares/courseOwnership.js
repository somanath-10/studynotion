const { isObjectIdOrHexString } = require("mongoose");
const Course = require("../models/Course");

async function checkOwnership(req, res, next, filter) {
    try {
        const course = await Course.exists({ ...filter, instructor: req.user.id });
        if (!course) return res.status(404).json({ success: false, message: "Course or section not found" });
        next();
    } catch {
        return res.status(500).json({ success: false, message: "Unable to check course ownership" });
    }
}

exports.requireCourseOwner = (req, res, next) => {
    const { courseId, sectionId } = req.body;
    if (!isObjectIdOrHexString(courseId) || (sectionId !== undefined && !isObjectIdOrHexString(sectionId))) {
        return res.status(400).json({ success: false, message: "Provide a valid course and section ID" });
    }
    const filter = { _id: courseId };
    if (sectionId) filter.courseContent = sectionId;
    return checkOwnership(req, res, next, filter);
};

exports.requireSectionOwner = (req, res, next) => {
    const { sectionId } = req.body;
    if (!isObjectIdOrHexString(sectionId)) {
        return res.status(400).json({ success: false, message: "Provide a valid section ID" });
    }
    return checkOwnership(req, res, next, { courseContent: sectionId });
};
