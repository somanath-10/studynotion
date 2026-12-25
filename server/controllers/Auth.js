const User = require("../models/User");
const OTP = require("../models/OTP");
const Profile = require("../models/Profile");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const otpGenerator = require("otp-generator");
const mailSender = require("../utils/mailSender");
const { passwordUpdated } = require("../mail/templates/passwordUpdate");
const { isEmail, isPassword, escapeHtml, findAccount } = require("../utils/account");

exports.sendOTP = async (req, res) => {
    const { email } = req.body;
    if (!isEmail(email)) {
        return res.status(400).json({ success: false, message: "Enter a valid email address" });
    }

    try {
        if (await findAccount(email)) {
            return res.status(409).json({ success: false, message: "An account already uses this email" });
        }

        const otp = otpGenerator.generate(6, {
            upperCaseAlphabets: false,
            lowerCaseAlphabets: false,
            specialChars: false,
        });
        await OTP.create({ email: email.trim().toLowerCase(), otp });
        return res.json({ success: true, message: "Verification code sent" });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to send the verification code" });
    }
};

exports.signUp = async (req, res) => {
    const { firstName, lastName, accountType, email, password, confirmpassword, contactNumber, otp } = req.body;
    if (![firstName, lastName].every((name) => typeof name === "string" && name.trim()) ||
        !["Student", "Instructor"].includes(accountType) || !isEmail(email) ||
        !isPassword(password) || password !== confirmpassword || !/^\d{6}$/.test(String(otp))) {
        return res.status(400).json({ success: false, message: "Check your signup details and verification code" });
    }

    let profile;
    try {
        const address = email.trim().toLowerCase();
        if (await findAccount(email)) {
            return res.status(409).json({ success: false, message: "An account already uses this email" });
        }
        const latest = await OTP.findOne({
            email: address,
            createdAt: { $gt: new Date(Date.now() - 5 * 60 * 1000) },
        }).sort({ createdAt: -1, _id: -1 });
        if (!latest || latest.otp !== String(otp)) {
            return res.status(400).json({ success: false, message: "The verification code is incorrect or expired" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        profile = await Profile.create({ gender: null, dateOfBirth: null, about: null, contactNumber });
        await User.create({
            firstName,
            lastName,
            email: address,
            password: hashedPassword,
            accountType,
            additionalDetails: profile._id,
            image: `https://api.dicebear.com/5.x/initials/svg?seed=${encodeURIComponent(`${firstName} ${lastName}`)}`,
        });
    } catch (error) {
        if (profile) {
            await Profile.deleteOne({ _id: profile._id }).catch(() => console.error("Signup profile cleanup failed"));
        }
        if (error.code === 11000) {
            return res.status(409).json({ success: false, message: "An account already uses this email" });
        }
        return res.status(500).json({ success: false, message: "Unable to create the account" });
    }

    await OTP.deleteMany({ email: email.trim().toLowerCase() })
        .catch(() => console.error("Verification code cleanup failed"));
    return res.status(201).json({ success: true, message: "Account created" });
};

exports.login = async (req, res) => {
    const { email, password } = req.body;
    if (!isEmail(email) || typeof password !== "string" || !password) {
        return res.status(400).json({ success: false, message: "Enter your email and password" });
    }

    try {
        const user = await findAccount(email).select("+password +sessionVersion").populate("additionalDetails");
        if (!user || user.active === false || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ success: false, message: "Invalid email or password" });
        }
        const token = jwt.sign({
            id: user.id,
            version: user.sessionVersion ?? 0,
        }, process.env.JWT_SECRET, { expiresIn: "20h", algorithm: "HS256" });
        const { password: _password, sessionVersion, ...profile } = user.toObject();
        return res.json({ success: true, token, user: profile });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to sign in" });
    }
};

exports.changePassword = async (req, res) => {
    const { oldPassword, newPassword, confirmNewPassword } = req.body;
    if (typeof oldPassword !== "string" || !isPassword(newPassword) || newPassword !== confirmNewPassword) {
        return res.status(400).json({ success: false, message: "Enter the current password and matching new passwords" });
    }

    try {
        const user = await User.findById(req.user.id).select("+password");
        if (!user || !(await bcrypt.compare(oldPassword, user.password))) {
            return res.status(400).json({ success: false, message: "The current password is incorrect" });
        }
        const password = await bcrypt.hash(newPassword, 10);
        const updated = await User.updateOne({ _id: user.id, password: user.password }, {
            $set: { password },
            $unset: { token: 1, resetPasswordExpires: 1 },
            $inc: { sessionVersion: 1 },
        });
        if (!updated.modifiedCount) {
            return res.status(409).json({ success: false, message: "The password changed. Sign in again." });
        }
        const name = escapeHtml(`${user.firstName} ${user.lastName}`);
        await mailSender(user.email, "Password updated", passwordUpdated(escapeHtml(user.email), `Password updated for ${name}`))
            .catch(() => console.error("Password update notification failed"));
        return res.json({ success: true, message: "Password updated. Sign in with the new password." });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to update the password" });
    }
};
