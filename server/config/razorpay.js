const Razorpay = require("razorpay");

let instance;

exports.getRazorpay = () => {
    if (!process.env.RAZORPAY_KEY || !process.env.RAZORPAY_SECRET) return null;
    instance ??= new Razorpay({ key_id: process.env.RAZORPAY_KEY, key_secret: process.env.RAZORPAY_SECRET });
    return instance;
};
