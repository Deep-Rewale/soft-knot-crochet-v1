const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
   user:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"Users",
    required:true,
   },

   items:[
    {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Products",
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    priceAtOrder: {
      type: Number,
      required: true
    }
  }
   ],
   totalPrice:{
     type:Number,
     required:true,
     default:0
   },
   shippingAddress:{
     fullName: {
    type: String,
    required: true,
  },
  phoneNumber: {
    type: String,
    required: true,
  },
  address: {
    type: String,
    required: true,
  },
  city: {
    type: String,
    required: true,
  },
  state: {
    type: String,
    required: true,
  },
  country: {
    type: String,
    required: true,
  },
  pincode: {
    type: String,
    required: true,
  },
   },
   orderStatus:{
    type:String,
    required:true,
    enum:["Pending","Confirmed","Preparing","Shipped","Delivered","Cancelled"],
    default:"Pending"
   },
   paymentMethod:{
    type:String,
    required:true,
    enum:["COD","UPI","CARD","Net Banking"],
    default:"COD"
   },

   paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Failed", "Refunded"],
    default: "Pending"
},

paymentId: {
    type: String,
    default: null
},

razorpayOrderId: {
    type: String,
    default: null
},

},
{
    timestamps: true
})

const OrderModule = mongoose.model("Orders", orderSchema);

module.exports = OrderModule