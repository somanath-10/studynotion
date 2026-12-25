const mongoose=require("mongoose");

// Records what each Razorpay order was for, so verification never trusts the browser's course list.
const paymentOrderSchema=new mongoose.Schema({
    orderId:{
        type:String,
        required:true,
        unique:true,
    },
    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User",
        required:true,
    },
    courses:[
        {
            type:mongoose.Schema.Types.ObjectId,
            ref:"Course",
        }
    ],
    amount:{
        type:Number,
        required:true,
    },
    paymentId: String,
    status:{
        type:String,
        enum:["created","paid"],
        default:"created",
    },
},{timestamps:true})

module.exports=mongoose.model("PaymentOrder",paymentOrderSchema);
