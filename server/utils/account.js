const User = require("../models/User");

exports.isEmail = (value) => typeof value === "string" && value.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

exports.isPassword = (value) => typeof value === "string" && value.length >= 8 &&
    Buffer.byteLength(value) <= 72;

exports.findAccount = (email) => {
    const address = email.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return User.findOne({ email: new RegExp(`^${address}$`, "i") });
};

const htmlEntities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
exports.escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => htmlEntities[character]);
