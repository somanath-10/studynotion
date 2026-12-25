const jwt = require("jsonwebtoken");
const User = require("../models/User");

exports.auth = async (req, res, next) => {
    const token = req.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const unauthorized = () => res.status(401).json({
        success: false,
        message: "Sign in to continue",
    });

    if (!token) return unauthorized();

    let session;
    try {
        session = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
        return unauthorized();
    }

    try {
        const user = await User.findById(session.id).select("accountType active +sessionVersion");
        if (!user || user.active === false || (session.version ?? 0) !== (user.sessionVersion ?? 0)) {
            return unauthorized();
        }
        req.user = { id: user.id, role: user.accountType };
        next();
    } catch {
        return res.status(500).json({ success: false, message: "Unable to validate the session" });
    }
};

function requireRole(role) {
    return (req, res, next) => {
        if (req.user?.role !== role) {
            return res.status(403).json({ success: false, message: "Access denied" });
        }
        next();
    };
}

exports.isStudent = requireRole("Student");
exports.isInstructor = requireRole("Instructor");
exports.isAdmin = requireRole("Admin");
