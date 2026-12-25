const { contactUsEmail } = require("../mail/templates/contactFormRes");
const mailSender = require("../utils/mailSender");
const { escapeHtml, isEmail } = require("../utils/account");

exports.contactUsController = async (req, res) => {
    const { email, firstname, lastname, message, phoneNo, countrycode } = req.body;
    if (!isEmail(email) || ![firstname, message].every((field) => typeof field === "string" && field.trim()) ||
        ![lastname, phoneNo, countrycode].every((field) => field === undefined || typeof field === "string")) {
        return res.status(400).json({ success: false, message: "Enter your name, email, and message" });
    }

    const recipient = process.env.CONTACT_EMAIL || process.env.MAIL_USER;
    const content = contactUsEmail(...[email, firstname, lastname, message, phoneNo, countrycode]
        .map((value) => escapeHtml(value ?? "")));
    try {
        await mailSender(recipient, "StudyNotion contact message", content);
    } catch {
        return res.status(502).json({ success: false, message: "Unable to send the message. Please try again." });
    }
    await mailSender(email.trim(), "We received your StudyNotion message", content)
        .catch(() => console.error("Contact confirmation email failed"));
    return res.json({ success: true, message: "Message sent" });
};
