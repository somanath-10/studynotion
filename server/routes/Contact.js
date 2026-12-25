const express = require("express")
const router = express.Router()
const { contactUsController } = require("../controllers/ContactUs")
const { rateLimit } = require("express-rate-limit")

const contactLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: { success: false, message: "Too many messages. Please try again later." },
})
router.post(["/contact", "/reach/contact"], contactLimit, contactUsController)

module.exports = router
