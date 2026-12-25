const { isObjectIdOrHexString } = require("mongoose");
const SubSection = require("../models/SubSection");
const Section = require("../models/Section");
const CourseProgress = require("../models/CourseProgress");
const { uploadImageToCloudinary } = require("../utils/imageUploader");

const isText = (value) => typeof value === "string" && value.trim();
const isVideo = (file) => Boolean(file?.tempFilePath && file.mimetype?.startsWith("video/"));
const uploadVideo = async (file) => {
    const video = await uploadImageToCloudinary(file, process.env.FOLDER_NAME);
    if (video.resource_type !== "video" || !Number.isFinite(video.duration)) throw new Error("Invalid video");
    return { videoUrl: video.secure_url, timeDuration: String(video.duration) };
};

exports.createSubSection = async (req, res) => {
    const { title, description, sectionId } = req.body;
    const video = req.files?.video;
    if (!isText(title) || !isText(description) || !isVideo(video)) {
        return res.status(400).json({ success: false, message: "Enter a title, description, and video" });
    }

    try {
        if (!(await Section.exists({ _id: sectionId }))) {
            return res.status(404).json({ success: false, message: "Section not found" });
        }
        const lesson = await SubSection.create({ title, description, ...await uploadVideo(video) });
        const section = await Section.findByIdAndUpdate(sectionId,
            { $addToSet: { subSection: lesson._id } }, { new: true }).populate("subSection");
        if (!section) {
            await SubSection.deleteOne({ _id: lesson._id });
            return res.status(404).json({ success: false, message: "Section not found" });
        }
        return res.status(201).json({ success: true, data: section });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to create the lecture" });
    }
};

exports.updateSubSection = async (req, res) => {
    const { sectionId, title, description } = req.body;
    const lessonId = req.body.subsectionId ?? req.body.subSectionId;
    const video = req.files?.video;
    if (!isObjectIdOrHexString(lessonId) || (title !== undefined && !isText(title)) ||
        (description !== undefined && !isText(description)) || (video && !isVideo(video))) {
        return res.status(400).json({ success: false, message: "Provide valid lecture details" });
    }

    try {
        const member = await Section.exists({ _id: sectionId, subSection: lessonId });
        const lesson = member && await SubSection.findById(lessonId);
        if (!lesson) return res.status(404).json({ success: false, message: "Lecture not found" });
        if (title !== undefined) lesson.title = title;
        if (description !== undefined) lesson.description = description;
        if (video) lesson.set(await uploadVideo(video));
        await lesson.save();
        const section = await Section.findById(sectionId).populate("subSection");
        return res.json({ success: true, data: section });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to update the lecture" });
    }
};

exports.deleteSubSection = async (req, res) => {
    const { sectionId, subsectionId } = req.body;
    if (!isObjectIdOrHexString(subsectionId)) {
        return res.status(400).json({ success: false, message: "Provide a valid lecture ID" });
    }
    try {
        if (!(await Section.exists({ _id: sectionId, subSection: subsectionId }))) {
            return res.status(404).json({ success: false, message: "Lecture not found" });
        }
        await Promise.all([
            SubSection.deleteOne({ _id: subsectionId }),
            CourseProgress.updateMany({ completedVideos: subsectionId }, { $pull: { completedVideos: subsectionId } }),
        ]);
        const section = await Section.findByIdAndUpdate(sectionId,
            { $pull: { subSection: subsectionId } }, { new: true }).populate("subSection");
        return res.json({ success: true, data: section });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to delete the lecture" });
    }
};
