const razorpay = require("../services/razorpay.service")
const CartModule = require("../models/cart.model")
const UserModule = require("../models/users.model")
const OrderModule =  require("../models/order.model")
const sendEmail = require("../utils/sendEmail")
const orderConfirmationEmail = require("../services/ordersEmails/orderConfirmation")
const crypto = require("crypto");
const { success } = require("zod")

async function createRazorpayOrder(req,res) {
    try{
       
    const cart = await CartModule.findOne({
        user:req.user.id
    }) 

    if(!cart){
       return res.status(404).json({
     success:false,
     message:"We couldn't find your cart. Please refresh your cart and try again."
       }) 
    }
     
    if(cart.items.length === 0){
        return res.status(400).json({
            success:false,
            message:"Your cart is empty. Add products before proceeding to payment."
        })
    }
    const amount = cart.totalPrice

    if(!amount || amount <= 0){
        return res.status(400).json({
            success:false,
            message:"Your cart total is invalid. Please review your cart and try again."
        })
    }

    // Razor pay accept ampunt in paise
    const amountInPaise = Math.round(amount * 100)
     
    const razorpayOrder = await razorpay.orders.create({
        amount:amountInPaise,
        currency:"INR",
        receipt:`receipt_${Date.now()}`
    })

    return res.status(201).json({
        success:true,
        message:"Payment initiated successfully. Please complete your payment to place your order.",
        order:razorpayOrder
    })

    }catch(error){
      console.error("Razorpay Order Error:", error);

      return res.status(409).json({
        success:false,
        message:"We couldn't initiate your payment right now. Please try again."
      })
    }
}

async function verifyPayment(req,res) {

    
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature,shippingAddress} = req.body
     
     if (
        !razorpay_order_id ||
        !razorpay_payment_id ||
        !razorpay_signature || 
        !shippingAddress 
    ) {
        return res.status(400).json({
            success: false,
            message: "Some payment details are missing. Please try again or restart the payment process."
        });
    }
    
    try{
       const generateSignature = crypto.createHmac("sha256",process.env.RAZORPAY_KEY_SECRET).update( 
        razorpay_order_id + "|" + razorpay_payment_id
        ).digest("hex")

        if(generateSignature !== razorpay_signature){
            return res.status(400).json({
           success:false,
           message:"We couldn't verify your payment. Please contact support if money was deducted from your account."
            })
        }

        const payment = await razorpay.payments.fetch(razorpay_payment_id);

        let actualPaymentMethod;     
if (payment.method === "upi") {
    actualPaymentMethod = "UPI";
} else if (payment.method === "card") {
    actualPaymentMethod = "CARD";
} else if (payment.method === "netbanking") {
    actualPaymentMethod = "Net Banking";
}
if (!actualPaymentMethod) {
    return res.status(400).json({
        success: false,
        message: "This payment method isn't supported. Please try another payment method."
    });
}
        const existingOrder = await OrderModule.findOne({
            razorpayOrderId : razorpay_order_id
        })

        if(existingOrder){
            return res.status(409).json({
                success:false,
                message:"An order has already been created for this payment."
            })
        }

        const cart = await CartModule.findOne({
            user:req.user.id
        }).populate("items.product")

        if(!cart) {
    return res.status(404).json({
        success: false,
        message: "We couldn't find your cart. Please refresh and try again."
    });
}   

if (cart.items.length === 0) {
    return res.status(400).json({
        success: false,
        message: "Your cart is empty. Add products before completing your order."
    });
}
   
const orderItems = cart.items.map(item => ({
    product: item.product,
    quantity: item.quantity,
    priceAtOrder: item.priceAtAddition
}));

const order = await OrderModule.create({
    user:req.user.id,
    items:orderItems,
    totalPrice:cart.totalPrice,
    shippingAddress,
    paymentMethod: actualPaymentMethod,

    orderStatus: "Confirmed",

     paymentStatus: "Paid",

     paymentId:razorpay_payment_id,
     razorpayOrderId:razorpay_order_id
})
  
const user = await UserModule.findById(req.user.id)


if (!user) {
    return res.status(404).json({
        success: false,
        message: "We couldn't verify your account. Please log in again."
    });
}
await sendEmail({
    to:user.email,
    subject: "Order Confirmed - SOft Knot Crochet",
    html: orderConfirmationEmail(user, order, cart)
})

   cart.items = [],
   cart.totalPrice = 0

   await cart.save()

        return res.status(200).json({
            success:true,
            message:"Payment successful! Your order has been confirmed.",
            paymentId:razorpay_payment_id,
            razorpayOrderId:razorpay_order_id
        })
    }catch(error){
    console.error("Payment Verification Error:", error);
    
    return res.status(500).json({
            success: false,
            message: "We couldn't complete payment verification. Please check your order status before trying to pay again."
        });

    }
}

module.exports = { createRazorpayOrder, verifyPayment }