const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { createHmac, randomUUID } = require("node:crypto");
const { once } = require("node:events");
const { mkdtemp, readFile, realpath, rm } = require("node:fs/promises");
const net = require("node:net");
const os = require("node:os");
const path = require("node:path");
const { before, after, mock, test } = require("node:test");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const cloudinary = require("cloudinary").v2;
const User = require("../models/User");
const Profile = require("../models/Profile");
const OTP = require("../models/OTP");
const Course = require("../models/Course");
const CourseProgress = require("../models/CourseProgress");
const PaymentOrder = require("../models/PaymentOrder");
const config = require("../config/razorpay");

const jwtSecret = "isolated-test-jwt";
const paymentSecret = "isolated-test-payments";
Object.assign(process.env, {
    JWT_SECRET: jwtSecret, RAZORPAY_SECRET: paymentSecret, RAZORPAY_KEY: "fixture-key",
    FRONTEND_URL: "http://localhost:3000", CORS_ORIGINS: "http://localhost:3000",
    MAIL_HOST: "smtp.example.test", MAIL_USER: "support@example.test", MAIL_PASS: "fixture",
});

const sent = [];
const orders = new Map();
const payments = new Map();
mock.method(nodemailer, "createTransport", () => ({ async sendMail(message) { sent.push(message); } }));
mock.method(cloudinary.uploader, "upload", async (file) => (await readFile(file, "utf8")) === "video fixture"
    ? { secure_url: "https://media.example.test/lecture.mp4", resource_type: "video", duration: 60 }
    : { secure_url: "https://media.example.test/thumbnail.png", resource_type: "image" });
mock.method(config, "getRazorpay", () => ({
    orders: { async create(input) {
        const id = "order_" + randomUUID();
        const order = { id, ...input };
        orders.set(id, order);
        return order;
    } },
    payments: { async fetch(id) { return payments.get(id); } },
}));
const app = require("../index");

let mongo;
let dataDir;
let tempRoot;
let http;
let base;

before(async () => {
    let uri = process.env.TEST_DATABASE_URL;
    if (!uri) {
        tempRoot = await realpath(os.tmpdir());
        dataDir = await mkdtemp(path.join(tempRoot, "studynotion-regression-"));
        const portFinder = net.createServer().listen(0, "127.0.0.1");
        await once(portFinder, "listening");
        const { port } = portFinder.address();
        await new Promise((resolve) => portFinder.close(resolve));
        mongo = spawn("mongod", ["--quiet", "--dbpath", dataDir, "--port", String(port), "--bind_ip", "127.0.0.1"],
            { windowsHide: true, stdio: "ignore" });
        await once(mongo, "spawn");
        uri = "mongodb://127.0.0.1:" + port;
    }
    await mongoose.connect(uri, { dbName: "studynotion_regression_" + randomUUID().replaceAll("-", ""), serverSelectionTimeoutMS: 20000 });
    await User.init();
    http = app.listen(0, "127.0.0.1");
    await once(http, "listening");
    base = "http://127.0.0.1:" + http.address().port + "/api/v1/auth";
});

after(async () => {
    try {
        if (http) await new Promise((resolve) => http.close(resolve));
        if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
    } finally {
        await mongoose.disconnect();
        if (mongo?.pid && mongo.exitCode === null && mongo.signalCode === null) {
            const closed = once(mongo, "close");
            mongo.kill();
            await closed;
        }
        if (dataDir) {
            const resolved = await realpath(dataDir);
            assert.equal(path.dirname(resolved), tempRoot);
            assert.ok(path.basename(resolved).startsWith("studynotion-regression-"));
            await rm(resolved, { recursive: true, force: true, maxRetries: 5 });
        }
    }
});

async function request(method, endpoint, { data, token, status = 200 } = {}) {
    const headers = { Origin: "http://localhost:3000" };
    if (token) headers.Authorization = "Bearer " + token;
    if (data !== undefined && !(data instanceof FormData)) headers["Content-Type"] = "application/json";
    const response = await fetch(base + endpoint, {
        method, headers, signal: AbortSignal.timeout(6000), body: data instanceof FormData ? data : JSON.stringify(data),
    });
    const json = response.status === 204 ? null : await response.json();
    assert.equal(response.status, status, method + " " + endpoint + " returned " + JSON.stringify(json));
    return json;
}

async function account(role, name) {
    const profile = await Profile.create({});
    const user = await User.create({
        firstName: name, lastName: "Fixture", email: name + "@example.test", accountType: role,
        password: "test-fixture", image: "https://media.example.test/avatar.png", additionalDetails: profile._id,
    });
    return jwt.sign({ id: user.id, version: 0 }, jwtSecret);
}
test("signup, reset and profile work against MongoDB", async () => {
    const email = "new-student@example.test";
    const data = {
        firstName: "New", lastName: "Student", accountType: "Student", email: email.toUpperCase(),
        password: "first-password", confirmpassword: "first-password",
    };
    await request("POST", "/sendotp", { data: { email } });
    const code = await OTP.findOne({ email });
    assert.ok(code.createdAt.getTime() > Date.now() - 60_000);
    assert.match(sent.at(-1).html, new RegExp(code.otp));
    await request("POST", "/signup", { data: { ...data, otp: code.otp }, status: 201 });
    assert.equal(await OTP.countDocuments({ email }), 0);

    const login = await request("POST", "/login", { data });
    assert.equal(login.user.email, email);
    assert.equal(login.user.password, undefined);
    assert.equal(login.user.token, undefined);
    const { userDetails: updated } = await request("PUT", "/updateProfile", {
        token: login.token,
        data: { firstName: "Updated", lastName: "Student", about: "Learning", contactNumber: "1234567890" },
    });
    assert.equal(updated.additionalDetails.about, "Learning");
    const profile = await request("GET", "/getUserDetails", { token: login.token });
    assert.equal(profile.data.firstName, "Updated");
    assert.equal(profile.data.password, undefined);

    await request("POST", "/contact", { data: { email, firstname: "New", message: "Contact request" } });
    assert.equal(sent.at(-1).to, email);

    await request("POST", "/reset-password-token", { data: { email } });
    const token = sent.at(-1).html.match(/http:\/\/localhost:3000\/update-password\/([0-9a-f]{64})/)[1];
    const changed = { password: "second-password", confirmPassword: "second-password", token };
    await request("POST", "/reset-password", { data: changed });
    await request("POST", "/reset-password", { data: changed, status: 400 });
    await request("GET", "/getUserDetails", { token: login.token, status: 401 });
    const next = await request("POST", "/login", { data: { email, password: changed.password } });
    await request("DELETE", "/deleteProfile", { token: next.token });
    await request("GET", "/getUserDetails", { token: next.token, status: 401 });
});


test("course authoring, ownership, public visibility, paid access and progress agree", async () => {
    const admin = await account("Admin", "admin");
    const author = await account("Instructor", "author");
    const other = await account("Instructor", "other-author");
    const student = await account("Student", "learner");
    const category = { name: "Development", description: "Development courses" };
    await request("POST", "/createCategory", { data: category, token: student, status: 403 });
    const created = await request("POST", "/createCategory", { data: category, token: admin, status: 201 });
    const categoryId = created.data._id;
    const form = new FormData();
    for (const [key, value] of Object.entries({
        courseName: "Study Test", courseDescription: "A useful course", whatYouWillLearn: "Examples", price: "149.50",
        category: categoryId, tag: '["Testing"]', instructions: '["Practice"]',
    })) form.append(key, value);
    form.append("thumbnailImage", new Blob(["thumbnail"], { type: "image/png" }), "thumbnail.png");
    const draft = await request("POST", "/createCourse", { data: form, token: author, status: 201 });
    const courseId = draft.data._id;
    assert.equal(draft.data.status, "Draft");
    await request("POST", "/getCourseDetails", { data: { courseId }, status: 404 });
    await request("POST", "/capturePayment", { data: { courses: [courseId] }, token: student, status: 404 });
    await request("DELETE", "/deleteCourse", { data: { courseId }, status: 401 });
    await request("DELETE", "/deleteCourse", { data: { courseId }, token: other, status: 404 });
    await request("POST", "/editCourse", { data: { courseId, status: "Published" }, token: author, status: 400 });
    const section = await request("POST", "/addSection", { data: { courseId, sectionName: "Basics" }, token: author, status: 201 });
    const sectionId = section.updateCourse.courseContent[0]._id;
    await request("POST", "/updateSection", { data: { courseId, sectionId, sectionName: "Other" }, token: other, status: 404 });
    const lecture = new FormData();
    lecture.append("sectionId", sectionId);
    lecture.append("title", "First lecture");
    lecture.append("description", "Learn something");
    lecture.append("video", new Blob(["video fixture"], { type: "video/mp4" }), "lesson.mp4");
    const added = await request("POST", "/addSubSection", { data: lecture, token: author, status: 201 });
    const subsectionId = added.data.subSection[0]._id;
    await request("POST", "/editCourse", { data: { courseId, status: "Published" }, token: author });
    const visible = await request("POST", "/getCategoryPageDetails", { data: { categoryId } });
    assert.equal(visible.data.selectedCategory.course[0]._id, courseId);
    const details = await request("POST", "/getCourseDetails", { data: { courseId } });
    assert.equal(details.data.courseDetails.courseContent[0].subSection[0].videoUrl, undefined);
    await request("POST", "/getFullCourseDetails", { data: { courseId }, token: student, status: 404 });
    const progress = { courseId, subsectionId };
    await request("POST", "/updateCourseProgress", { data: progress, token: student, status: 404 });

    const checkout = await request("POST", "/capturePayment", { data: { courses: [courseId, courseId] }, token: student });
    const orderId = checkout.message.id;
    const paymentId = "pay_fixture";
    assert.equal(orders.get(orderId).amount, 14950);
    const confirmation = {
        razorpay_order_id: orderId, razorpay_payment_id: paymentId,
        razorpay_signature: createHmac("sha256", paymentSecret).update(orderId + "|" + paymentId).digest("hex"),
    };
    const providerPayment = { order_id: orderId, amount: 14950, currency: "INR", amount_refunded: 0, status: "authorized" };
    payments.set(paymentId, providerPayment);
    await request("POST", "/verifyPayment", { data: confirmation, token: student, status: 409 });
    assert.equal((await PaymentOrder.findOne({ orderId })).status, "created");
    providerPayment.status = "captured";
    await Promise.all([
        request("POST", "/verifyPayment", { data: confirmation, token: student }),
        request("POST", "/verifyPayment", { data: confirmation, token: student }),
    ]);
    assert.equal(sent.filter(({ subject }) => subject === "StudyNotion payment receipt").length, 1);
    assert.equal((await Course.findById(courseId)).studentsEnrolled.length, 1);
    const full = await request("POST", "/getFullCourseDetails", { data: { courseId }, token: student });
    assert.equal(full.data.courseDetails.courseContent[0].subSection[0].videoUrl, "https://media.example.test/lecture.mp4");
    await Promise.all([
        request("POST", "/updateCourseProgress", { data: progress, token: student }),
        request("POST", "/updateCourseProgress", { data: progress, token: student }),
    ]);
    assert.equal(await CourseProgress.countDocuments({ courseID: courseId }), 1);
    assert.equal((await request("GET", "/getEnrolledCourses", { token: student })).data[0].progressPercentage, 100);
    await request("POST", "/createRating", { data: { courseId, review: "Clear lesson", rating: 5 }, token: student, status: 201 });
    await request("POST", "/createRating", { data: { courseId, review: "Again", rating: 5 }, token: student, status: 409 });
    await request("DELETE", "/deleteCourse", { data: { courseId }, token: author, status: 409 });
});
