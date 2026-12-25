const mongoose=require('mongoose');
const mailSender = require('../utils/mailSender');
const emailTemplate = require("../mail/templates/emailVerificationTemplate");


const OTPSchema=new mongoose.Schema({

    email:{
        type:String,
        required:true
    },
    otp:{
        type:String,
        required:true
    },
    createdAt:{
        type:Date,
        default:Date.now,
        expires: 5*60,
    },

});

OTPSchema.pre("save", async function () {
    if (this.isNew) {
		await mailSender(this.email, "StudyNotion email verification", emailTemplate(this.otp));
	}
})
module.exports=mongoose.model("OTP",OTPSchema);
