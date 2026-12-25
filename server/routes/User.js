const express = require("express")
const router = express.Router()

// Routes for Login, Signup,sendotp ,changepassword  and Authentication and resetpassword;


// Import the required controllers and middleware functions
const { login, signUp, sendOTP, changePassword,} = require("../controllers/Auth")
const { resetPasswordToken,  resetPassword,} = require("../controllers/ResetPassword")
const { auth } = require("../middlewares/auth")
const { rateLimit } = require("express-rate-limit")
const authLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts. Please try again later." },
})


// ********************************************************************************************************
//                                      Authentication routes                                             *
// ********************************************************************************************************
router.post("/login", authLimit, login)
router.post("/signup", authLimit, signUp)
router.post("/sendotp", authLimit, sendOTP)
router.post("/changepassword", authLimit, auth, changePassword)



// ********************************************************************************************************
//                                      Reset Password                                                    *
// ********************************************************************************************************
router.post("/reset-password-token", authLimit, resetPasswordToken)
router.post("/reset-password", authLimit, resetPassword)


module.exports = router
