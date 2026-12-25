const { isObjectIdOrHexString } = require("mongoose");
const Category = require("../models/Category");
const Course = require("../models/Course");
const { publicCourse, publicInstructor } = require("../utils/courseContent");

exports.createCategory = async (req, res) => {
    const { name, description } = req.body;
    if (typeof name !== "string" || !name.trim() || typeof description !== "string" || !description.trim()) {
        return res.status(400).json({ success: false, message: "Enter a category name and description" });
    }
    try {
        const category = await Category.create({ name, description });
        return res.status(201).json({ success: true, data: category });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to create the category" });
    }
};

exports.showAllCategories = async (_req, res) => {
    try {
        const categories = await Category.find().select("name description").sort("name");
        return res.json({ success: true, data: categories });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to list categories" });
    }
};

exports.categoryPageDetails = async (req, res) => {
    const { categoryId } = req.body;
    if (!isObjectIdOrHexString(categoryId)) {
        return res.status(400).json({ success: false, message: "Invalid category ID" });
    }
    const catalogFields = "courseName thumbnail instructor ratingAndreviews price studentsEnrolled category createdAt";
    try {
        const [categories, courses] = await Promise.all([
            Category.find().select("name description course").lean(),
            Course.find(publicCourse).select(catalogFields).populate(publicInstructor)
                .populate({ path: "ratingAndreviews", select: "rating" }).sort({ createdAt: -1 }).lean(),
        ]);
        const selected = categories.find((category) => String(category._id) === categoryId.toLowerCase());
        if (!selected) return res.status(404).json({ success: false, message: "Category not found" });

        const summaries = courses.map(({ studentsEnrolled, ...course }) => ({
            ...course, enrollmentCount: studentsEnrolled?.length ?? 0,
        }));
        const browseCategory = (category) => {
            const existing = new Set((category.course || []).map(String));
            const course = summaries.filter((item) => item.category
                ? String(item.category) === String(category._id)
                : existing.has(String(item._id)));
            return { ...category, course };
        };
        const recommended = categories.filter((category) => category !== selected)
            .map(browseCategory).filter((category) => category.course.length);
        return res.json({
            success: true,
            data: {
                selectedCategory: browseCategory(selected),
                differentCategory: recommended[Math.floor(Math.random() * recommended.length)] ?? null,
                mostSellingCourses: [...summaries].sort((a, b) => b.enrollmentCount - a.enrollmentCount).slice(0, 10),
            },
        });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to load the catalog" });
    }
};
