const { createHmac, randomUUID, timingSafeEqual } = require("node:crypto");
const { isObjectIdOrHexString } = require("mongoose");
const { getRazorpay } = require("../config/razorpay");
const Course = require("../models/Course");
const User = require("../models/User");
const PaymentOrder = require("../models/PaymentOrder");
const mailSender = require("../utils/mailSender");
const { escapeHtml } = require("../utils/account");
const { publicCourse } = require("../utils/courseContent");
const { paymentSuccessEmail } = require("../mail/templates/paymentSuccessEmail");

const fail = (res, status, message) => res.status(status).json({ success: false, message });

exports.capturePayment = async (req, res) => {
    const { courses } = req.body;
    const userId = req.user.id;
    if (!Array.isArray(courses) || !courses.length || !courses.every((id) => typeof id === "string" && isObjectIdOrHexString(id))) {
        return fail(res, 400, "Choose at least one valid course");
    }
    const gateway = getRazorpay();
    if (!gateway) return fail(res, 503, "Checkout is unavailable");

    try {
        const courseIds = [...new Set(courses.map((id) => id.toLowerCase()))];
        const found = await Course.find({ _id: { $in: courseIds }, ...publicCourse }).select("price studentsEnrolled");
        if (found.length !== courseIds.length) return fail(res, 404, "A course is unavailable for purchase");
        if (found.some((course) => course.studentsEnrolled.some((id) => id.equals(userId)))) {
            return fail(res, 409, "You are already enrolled in a selected course");
        }
        const prices = found.map(({ price }) => Math.round(price * 100));
        const amount = prices.reduce((sum, price) => sum + price, 0);
        if (prices.some((price) => !Number.isSafeInteger(price) || price < 100) || !Number.isSafeInteger(amount)) {
            return fail(res, 400, "A selected course has an invalid price");
        }
        const order = await gateway.orders.create({ amount, currency: "INR", receipt: randomUUID() });
        await PaymentOrder.create({ orderId: order.id, userId, courses: courseIds, amount });
        return res.json({ success: true, message: order, key: process.env.RAZORPAY_KEY });
    } catch {
        return fail(res, 502, "Could not start checkout");
    }
};

exports.verifyPayment = async (req, res) => {
    const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
    const userId = req.user.id;
    if (typeof orderId !== "string" || !/^order_[A-Za-z0-9_-]{1,96}$/.test(orderId) ||
        typeof paymentId !== "string" || !/^pay_[A-Za-z0-9_-]{1,96}$/.test(paymentId) ||
        typeof signature !== "string" || !/^[a-f0-9]{64}$/i.test(signature)) {
        return fail(res, 400, "Invalid payment confirmation");
    }
    const gateway = getRazorpay();
    if (!gateway) return fail(res, 503, "Payment verification is unavailable");
    const expected = createHmac("sha256", process.env.RAZORPAY_SECRET).update(orderId + "|" + paymentId).digest();
    if (!timingSafeEqual(Buffer.from(signature, "hex"), expected)) return fail(res, 400, "Invalid payment signature");

    try {
        const order = await PaymentOrder.findOne({ orderId, userId });
        if (!order) return fail(res, 404, "Order not found");
        if (order.status === "paid") {
            if (order.paymentId && order.paymentId !== paymentId) return fail(res, 409, "This order has already been paid");
            return res.json({ success: true, message: "Payment verified" });
        }
        const payment = await gateway.payments.fetch(paymentId);
        if (payment.order_id !== order.orderId || payment.amount !== order.amount || payment.currency !== "INR" ||
            payment.status !== "captured" || payment.amount_refunded >= order.amount) {
            return fail(res, 409, "The order is awaiting confirmed payment");
        }
        if (await Course.countDocuments({ _id: { $in: order.courses } }) !== order.courses.length) {
            return fail(res, 409, "A purchased course could not be found");
        }
        const learner = await User.findOneAndUpdate({ _id: userId, accountType: "Student", active: { $ne: false } },
            { $addToSet: { courses: { $each: order.courses } } }, { new: true }).select("firstName email");
        if (!learner) return fail(res, 404, "Student account not found");
        const access = await Course.updateMany({ _id: { $in: order.courses } }, { $addToSet: { studentsEnrolled: userId } });
        if (access.matchedCount !== order.courses.length) return fail(res, 409, "A purchased course could not be found");

        const result = await PaymentOrder.updateOne({ _id: order._id, status: "created" }, { $set: { status: "paid", paymentId } });
        if (result.modifiedCount) {
            void mailSender(learner.email, "StudyNotion payment receipt",
                paymentSuccessEmail(escapeHtml(learner.firstName), order.amount / 100, orderId, paymentId))
                .catch(() => console.error("Payment receipt email failed"));
        }
        return res.json({ success: true, message: "Payment verified" });
    } catch {
        return fail(res, 502, "Could not confirm payment. Try verifying again.");
    }
};

// Older checkout pages still call this route. Verification sends the receipt using the saved order.
exports.sendPaymentSuccessEmail = async (req, res) => {
    const { orderId } = req.body;
    if (typeof orderId !== "string") return fail(res, 400, "Provide a valid order");
    try {
        if (!await PaymentOrder.exists({ orderId, userId: req.user.id })) return fail(res, 404, "Order not found");
        return res.sendStatus(204);
    } catch {
        return fail(res, 500, "Unable to check the order");
    }
};
