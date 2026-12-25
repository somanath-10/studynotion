const path = require("node:path");
const os = require("node:os");
const { rm } = require("node:fs/promises");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const fileUpload = require("express-fileupload");
const database = require("./config/database");
const { cloudinaryConnect } = require("./config/cloudinary");

const app = express();
const origins = (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || "")
    .split(",").map((origin) => origin.trim().replace(/\/+$/, "")).filter(Boolean);
if (process.env.TRUST_PROXY_HOPS) app.set("trust proxy", Number(process.env.TRUST_PROXY_HOPS));
app.use(cors(origins.length ? { origin: origins } : undefined));
app.use(express.json());
app.use((req, _res, next) => {
    req.body ??= {};
    next();
});

const parseUpload = fileUpload({
    useTempFiles: true,
    tempFileDir: path.join(os.tmpdir(), "studynotion-uploads"),
    limits: { fileSize: 100 * 1024 * 1024, files: 1 },
    abortOnLimit: true,
    limitHandler: (_req, res) => res.status(413).json({ success: false, message: "Upload exceeds 100 MB" }),
});
app.locals.parseUpload = (req, res, next) => {
    res.once("close", () => {
        for (const file of Object.values(req.files || {}).flat()) {
            if (file.tempFilePath) rm(file.tempFilePath, { force: true }).catch(() => console.error("Upload cleanup failed"));
        }
    });
    parseUpload(req, res, next);
};
for (const routes of ["User", "Payments", "Profile", "Course", "Contact"]) {
    app.use("/api/v1/auth", require("./routes/" + routes));
}
app.use((_req, res) => res.status(404).json({ success: false, message: "Endpoint not found" }));
app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = [400, 413, 415].includes(error.status) ? error.status : 500;
    return res.status(status).json({ success: false, message: status === 500 ? "Server error" : "Invalid request body" });
});

async function start() {
    if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) throw new Error("DATABASE_URL and JWT_SECRET are required");
    await database();
    cloudinaryConnect();
    const port = process.env.PORT || 4000;
    app.listen(port, () => console.log("StudyNotion API listening on port " + port));
}

if (require.main === module) {
    start().catch((error) => {
        console.error("API startup failed: " + error.message);
        process.exitCode = 1;
    });
}

module.exports = app;
