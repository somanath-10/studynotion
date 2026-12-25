const Section = require("../models/Section");
const Course = require("../models/Course");
const SubSection = require("../models/SubSection");
const CourseProgress = require("../models/CourseProgress");
const { courseContent } = require("../utils/courseContent");

const validName = (name) => typeof name === "string" && name.trim();

exports.createSection = async (req, res) => {
    const { sectionName, courseId } = req.body;
    if (!validName(sectionName)) return res.status(400).json({ success: false, message: "Enter a section name" });

    try {
        const section = await Section.create({ sectionName: sectionName.trim() });
        const updated = await Course.findOneAndUpdate({ _id: courseId, instructor: req.user.id },
            { $addToSet: { courseContent: section._id } }, { new: true });
        if (!updated) {
            await Section.deleteOne({ _id: section._id });
            return res.status(404).json({ success: false, message: "Course not found" });
        }
        await updated.populate(courseContent(true));
        return res.status(201).json({ success: true, updateCourse: updated });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to add the section" });
    }
};

exports.updateSection = async (req, res) => {
    const { sectionName, sectionId, courseId } = req.body;
    if (!validName(sectionName) || !sectionId) {
        return res.status(400).json({ success: false, message: "Enter a section name and ID" });
    }

    try {
        const updated = await Section.updateOne({ _id: sectionId }, { sectionName: sectionName.trim() });
        if (!updated.matchedCount) return res.status(404).json({ success: false, message: "Section not found" });
        const course = await Course.findById(courseId).populate(courseContent(true));
        return res.json({ success: true, data: course });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to update the section" });
    }
};

exports.deleteSection = async (req, res) => {
    const { sectionId, courseId } = req.body;
    if (!sectionId) return res.status(400).json({ success: false, message: "Provide a section ID" });

    try {
        const section = await Section.findById(sectionId);
        if (section) {
            const lessonIds = { $in: section.subSection };
            await Promise.all([
                SubSection.deleteMany({ _id: lessonIds }),
                CourseProgress.updateMany({ courseID: courseId }, { $pull: { completedVideos: lessonIds } }),
            ]);
            await Section.deleteOne({ _id: sectionId });
        }
        const course = await Course.findOneAndUpdate({ _id: courseId, instructor: req.user.id },
            { $pull: { courseContent: sectionId } }, { new: true }).populate(courseContent(true));
        if (!course) return res.status(404).json({ success: false, message: "Course not found" });
        return res.json({ success: true, data: course });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to delete the section" });
    }
};
