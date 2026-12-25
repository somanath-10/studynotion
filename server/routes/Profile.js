const router = require("express").Router();
const { auth, isInstructor, isStudent } = require("../middlewares/auth");
const {
    deleteAccount, updateProfile, getAllUserDetails, updateDisplayPicture, getEnrolledCourses, instructorDashboard,
} = require("../controllers/Profile");

router.delete(["/deleteProfile", "/profile/deleteProfile"], auth, deleteAccount);
router.put("/updateProfile", auth, updateProfile);
router.get(["/getUserDetails", "/profile/getUserDetails"], auth, getAllUserDetails);
router.get("/getEnrolledCourses", auth, isStudent, getEnrolledCourses);
router.put("/updateDisplayPicture", auth, (req, res, next) => req.app.locals.parseUpload(req, res, next), updateDisplayPicture);
router.get("/instructorDashboard", auth, isInstructor, instructorDashboard);

module.exports = router;
