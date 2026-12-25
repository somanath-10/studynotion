const express = require("express")
const router = express.Router()

//Route for :- createCourse , Section(add, update, delete) , Subsection(add, update, delete), getAllCourses, getCoursesDetails;
//Route for :- createCategory , showAllCategories , getCategoryPageDetails
//Route for :-  createRating , getAverageRating , getReviews
//Route for :- updateCourseProgress

 
const {createCourse,  getAllCourses,  getCourseDetails,  getFullCourseDetails, editCourse, getInstructorCourses,  deleteCourse,} = require("../controllers/Course")               // Course Controllers Import
const {showAllCategories, createCategory, categoryPageDetails, } = require("../controllers/Category")      // Categories Controllers Import
const {createSection,  updateSection,  deleteSection, } = require("../controllers/Section")                // Sections Controllers Import
const {createSubSection, updateSubSection,  deleteSubSection, } = require("../controllers/SubSection")     // Sub-Sections Controllers Import
const {createRating,  getAverageRating, getAllRating, } = require("../controllers/RatingAndReviews")        // Rating Controllers Import
const { auth, isInstructor, isStudent, isAdmin } = require("../middlewares/auth")                          // Importing Middlewares
const {updateCourseProgress } = require("../controllers/courseProgress");
const { requireCourseOwner, requireSectionOwner } = require("../middlewares/courseOwnership");
const upload = (req, res, next) => req.app.locals.parseUpload(req, res, next);


// ********************************************************************************************************
//                                      Course routes (only by Instructors)                               *
// ********************************************************************************************************
router.post("/createCourse", auth, isInstructor, upload, createCourse)
router.post("/addSection", auth, isInstructor, requireCourseOwner, createSection)
router.post("/updateSection", auth, isInstructor, requireCourseOwner, updateSection)
router.post("/deleteSection", auth, isInstructor, requireCourseOwner, deleteSection)
router.post("/updateSubSection", auth, isInstructor, upload, requireSectionOwner, updateSubSection)
router.post("/deleteSubSection", auth, isInstructor, requireSectionOwner, deleteSubSection)
router.post("/addSubSection", auth, isInstructor, upload, requireSectionOwner, createSubSection)
router.get("/getAllCourses",getAllCourses)                                               // Get all Registered Courses
router.post("/getCourseDetails", getCourseDetails)                                        // Get Details for a Specific Courses

router.post("/getFullCourseDetails", auth, getFullCourseDetails)
router.post("/editCourse", auth, isInstructor, upload, requireCourseOwner, editCourse)
router.get("/getInstructorCourses", auth, isInstructor, getInstructorCourses)           // Get all Courses Under a Specific Instructor
router.delete("/deleteCourse", auth, isInstructor, requireCourseOwner, deleteCourse)
router.post("/updateCourseProgress", auth, isStudent, updateCourseProgress);




// ********************************************************************************************************
//                                      Category routes (Only by Admin)                                   *
// ********************************************************************************************************
router.post("/createCategory", auth, isAdmin, createCategory)
router.get("/showAllCategories", showAllCategories)
router.post("/getCategoryPageDetails", categoryPageDetails)


// ********************************************************************************************************
//                                      Rating and Review (only by Student)                               *
// ********************************************************************************************************
router.post("/createRating", auth, isStudent, createRating)
router.get("/getAverageRating", getAverageRating)
router.get("/getReviews", getAllRating)


module.exports = router
