const { createHash, randomBytes } = require("node:crypto");
const bcrypt = require("bcrypt");
const User = require("../models/User");
const mailSender = require("../utils/mailSender");
const { isEmail, isPassword, escapeHtml, findAccount } = require("../utils/account");

const hashToken = (token) => createHash("sha256").update(token).digest("hex");

exports.resetPasswordToken = async (req, res) => {
    const { email } = req.body;
    if (!isEmail(email)) {
        return res.status(400).json({ success: false, message: "Enter a valid email address" });
    }

    try {
        const user = await findAccount(email);
        if (user) {
            const token = randomBytes(32).toString("hex");
            const storedToken = hashToken(token);
            const base = process.env.FRONTEND_URL || "http://localhost:3000";
            const url = new URL(`/update-password/${token}`, base).href;
            await User.updateOne({ _id: user.id }, {
                token: storedToken,
                resetPasswordExpires: new Date(Date.now() + 5 * 60 * 1000),
            });
            try {
                await mailSender(user.email, "Reset your StudyNotion password",
                    `<a href="${escapeHtml(url)}">Reset password</a>. This link expires in five minutes.`);
            } catch {
                await User.updateOne({ _id: user.id, token: storedToken }, {
                    $unset: { token: 1, resetPasswordExpires: 1 },
                });
                console.error("Password reset email failed");
            }
        }
        return res.json({ success: true, message: "If an account exists, we sent a password reset link" });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to request a password reset" });
    }
};

exports.resetPassword = async (req, res) => {
    const { password, token } = req.body;
    const confirmation = req.body.confirmPassword ?? req.body.confirmpassword;
    const rawToken = typeof token === "string" && /^[0-9a-f]{64}$/i.test(token);
    const legacyToken = typeof token === "string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(token);
    if (!(rawToken || legacyToken) || !isPassword(password) || password !== confirmation) {
        return res.status(400).json({ success: false, message: "Enter matching passwords and use a valid reset link" });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const result = await User.updateOne({
            token: legacyToken ? token : hashToken(token),
            resetPasswordExpires: { $gt: new Date() },
        }, {
            $set: { password: hashedPassword },
            $unset: { token: 1, resetPasswordExpires: 1 },
            $inc: { sessionVersion: 1 },
        });
        if (!result.modifiedCount) {
            return res.status(400).json({ success: false, message: "This reset link has expired or was already used" });
        }
        return res.json({ success: true, message: "Password reset successfully" });
    } catch {
        return res.status(500).json({ success: false, message: "Unable to reset the password" });
    }
};
