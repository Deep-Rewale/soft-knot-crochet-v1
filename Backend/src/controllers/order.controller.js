const mongoose = require("mongoose")
const OrderModule = require("../models/order.model")
const CartModule = require("../models/cart.model")
const orderValidation = require("../validators/order.validator")
const UserModule =  require("../models/users.model")
const orderConfirmationEmail = require("../services/ordersEmails/orderConfirmation")
const sendEmail = require("../utils/sendEmail")
const orderStatusUpdateEmail = require("../services/ordersEmails/orderStatusUpdate")

// create the order
async function createOrder(req,res){
    // requesting data from frontend
    const {shippingAddress,  paymentMethod} = req.body
   
    // validating user data 
    const vaildateOrderData = orderValidation.safeParse(req.body)
    
    if(!vaildateOrderData.success){
        return res.status(409).json({
            success:false,
            message:"Please check your shipping address and payment details before placing your order.",
        })
    }
try{
 //  finding the user cart 
     const cart = await CartModule.findOne({
        user:req.user.id
     }).populate("items.product");

     // getting user email id
     const user =  await UserModule.findById(req.user.id)
  
     if (!user) {
  return res.status(404).json({
    success: false,
    message: "We couldn't verify your account. Please log in again and try placing your order."
  });
}

//  checking cart exits or not
   if(!cart){
    return res.status(400).json({
       success:false,
    message:"Your cart couldn't be found. Please add products to your cart and try again."
    })
   }

// checking in cart items exits or not
 if(cart.items.length === 0){
return res.status(404).json({
    success:false,
    message:"Your cart is empty. Add some products before placing your order."
})
 }
 
// id cart is not empty create the order
// lets copy the cart to order and create the order

 const orderItems = cart.items.map(item =>({ 
       product:item.product,
       quantity:item.quantity,
       priceAtOrder:item.priceAtAddition
 }))
 
//  copy got lets create the order
 const order = await OrderModule.create({
    user:req.user.id,
    items:orderItems,
    totalPrice:cart.totalPrice,
    shippingAddress,
    paymentMethod
 })

// sending email of order
await sendEmail({
     to: user.email,
    subject: "We've received your order - Soft Knot Crochet",
    html: orderConfirmationEmail(user, order,cart)
})

//  after creatinf order lets clear the cart

 cart.items = [],
 cart.totalPrice = 0
  
 await cart.save();

 return res.status(201).json({
    success:true,
    message:"Your order has been placed successfully! A confirmation email is on its way.",
    order
 })
}catch(err){
    return res.status(500).json({
        success:false,
        message:"We couldn't place your order right now. Please try again."
    },console.error(err))
}
 
}

// get all orders 
async function getAllOrders(req,res){
//   get the user id 
try{
const orders = await OrderModule.find({
    user:req.user.id
}).populate("items.product","name price images").sort({
    createdAt:-1
})

if(orders.length === 0){
    return res.status(200).json({
    success:true,
    message:"You haven't placed any orders yet. Your future purchases will appear here"
    })
}

return res.status(200).json({
    success:true,
    message:"Your orders have been loaded successfully.",
    orders
})


}catch(err){

  return res.status(500).json({
    success:false,
    message:"We couldn't load your orders right now. Please try again."
  })
}

}

// get a single order 
async function getSingleOrder(req,res){

 
 //    requesting order id
  const orderId = req.params.id;
try{
//  get the order by id
const singleOrder = await OrderModule.findOne({
    _id:orderId,
    user:req.user.id
}).populate("items.product", "name price images")


if(!singleOrder){
    return res.status(404).json({
        success:false,
        message:"We couldn't find this order. It may not exist or may not belong to your account."
    })
}
// return the order
return res.status(200).json({
    success:true,
    message:"Order details loaded successfully.",
    singleOrder
})

}catch(err){
  return res.status(500).json({
    success:false,
    message:"We couldn't load your order details right now. Please try again."
  })
}

} 

// cancel order
async function cancelOrder(req,res) {
 const orderId = req.params.id;

  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid order reference. Please check the order and try again.",
    });
  }

  try {
    const order = await OrderModule.findOne({
      _id: orderId,
      user: req.user.id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "We couldn't find this order in your account.",
      });
    }

    const cancellableStatuses = ["Pending", "Confirmed"];

    if (!cancellableStatuses.includes(order.orderStatus)) {
      return res.status(409).json({
        success: false,
        message: `This order can no longer be cancelled because it is ${order.orderStatus.toLowerCase()}.`,
      });
    }

    order.orderStatus = "Cancelled";
    await order.save();

    return res.status(200).json({
      success: true,
      message: "Your order has been cancelled successfully.",
      orderStatus: order.orderStatus,
    });
  } catch (err) {
    console.error("Cancel order error:", err);

    return res.status(500).json({
      success: false,
      message: "We couldn't cancel your order right now. Please try again later.",
    });
  }
}

// get all orders to admin
async function getAllOrdersAdmin(req,res) {
    try{
      const orders = await OrderModule.find().populate("user", "username email").populate("items.product", "name price images").sort({ createdAt: -1 })

      if(orders.length === 0){
        return res.status(404).json({
            success:true,
            message:"No orders have been placed yet."
        })
      }

      return res.status(200).json({
        success:true,
        message:"Orders loaded successfully.",
        orders
      })

    }catch(err){
      return res.status(500).json({
        success:false,
        message:"Unable to load orders right now. Please try again later."
      })
    }
}

// order status updation by admin
async function orderStatusUpdate(req,res) {
    // requesting params id
   const orderId = req.params.id;

    //    requesting order status 
const { orderStatus } = req.body

//    vaildating orders id
  if(!mongoose.Types.ObjectId.isValid(orderId)){
    return res.status(501).json({
        success:false,
        message:"Invalid order reference. Please check the order and try again."
    })
  }
try{

  //   finding the order by id
  const order = await  OrderModule.findById(orderId) 
  
//   checking order exits 
if(!order){
    return res.status(404).json({
        success:false,
        message:"We couldn't find this order. It may have been removed or no longer exists."
    })
}
// vaildating order status
const allowedStatus = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Shipped",
  "Delivered",
  "Cancelled"
]

if(!allowedStatus.includes(orderStatus)){
    return res.status(409).json({
        success:false,
        message:"Invalid order status. Please select a valid status and try again."
    })
}


  order.orderStatus = orderStatus
  
  await order.save()


  const user = await UserModule.findById(order.user)


  if(user){


    await sendEmail({
        to:user.email,
        subject: `Order Update - ${orderStatus}`,
        html:orderStatusUpdateEmail(user,order)
    })
  }
  

  return res.status(200).json({
    success:true,
    message:"Order status updated successfully!",
    order
  })
}catch(err){
 return res.status(500).json({
    success:false,
    message:"We couldn't update the order status right now. Please try again."
 })
}
}
module.exports = { createOrder, getAllOrders, getSingleOrder, cancelOrder, getAllOrdersAdmin, orderStatusUpdate }