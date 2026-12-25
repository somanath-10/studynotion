const nodemailer = require("nodemailer");

let transporter;
module.exports = (email, subject, html) => {
    const { MAIL_HOST, MAIL_USER, MAIL_PASS } = process.env;
    if (!MAIL_HOST || !MAIL_USER || !MAIL_PASS) {
        return Promise.reject(new Error("Mail is not configured"));
    }
    const port = Number(process.env.MAIL_PORT || 587);
    transporter ??= nodemailer.createTransport({
        host: MAIL_HOST,
        port,
        secure: port === 465,
        auth: { user: MAIL_USER, pass: MAIL_PASS },
    });
    return transporter.sendMail({ from: { name: "StudyNotion", address: MAIL_USER }, to: email, subject, html });
};
