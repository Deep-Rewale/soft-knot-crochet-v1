const cartValidation = require("../validators/cart.validator")
const CartModel = require("../models/cart.model")
const ProductModel = require("../models/product.model")
const { default: mongoose } = require("mongoose")
const { success } = require("zod")


//  add to cart 
async function AddToCart(req,res){

  // requesting product id
 const { productId, quantity } = req.body;


// checking data came is valid or not
const dataCheck = cartValidation.safeParse({
    product:productId,
    quantity:quantity
})
if(!dataCheck.success){
    return res.status(409).json({
      success:false,
      message:"Please select a valid product and quantity." ,
      error:dataCheck.error.issues 
    })
}


//    checking id is valid or not
if(!mongoose.Types.ObjectId.isValid(productId)){
    return res.status(409).json({
        success:false,
        message:"Invalid product reference. Please refresh the page and try again."
    })
}



 try{
// if id is valid proce to finding product data
   const product = await ProductModel.findById(productId)

//    if no product found return from here 
 if(!product){
    return res.status(404).json({
        message:"This product could not be found. It may have been removed from the store.",
        success:false
    })
 }


  // check cart already exits or not
const cart = await CartModel.findOne({
    user:req.user.id
})

//  if product not exits then add it to cart
if(!cart){
  const createCart = await CartModel.create({
    user:req.user.id,
    items:[{
       product:productId,
       quantity:quantity,
       priceAtAddition:product.price,
       name:product.name
    }],
    totalPrice:product.price*quantity
  })

  return res.status(201).json({
    success:true,
    message:"Product added to your cart successfully!",
    createCart
})

}

// if in cart product  alreay exits
 const existingItem = cart.items.find(item => item.product.toString() === productId)

//   if exitsing item then increase the quatity
 if(existingItem){
  existingItem.quantity += Number(quantity)
 }else{
    cart.items.push({
        product:productId,
        quantity:quantity,
        priceAtAddition:product.price,
    })
 }
 
 
 cart.totalPrice = cart.items.reduce((total,item)=>{
    return total + (item.quantity * item.priceAtAddition)
 },0)
 
await cart.save()

 return res.status(201).json({
    success:true,
    message:"Your cart has been updated successfully!",
    cart,
 })

 }catch(err){
    return res.status(409).json({
        success:false,
        message:"We couldn't add this product to your cart. Please try again.",

    },console.log(err))
 }

}

// get cart
async function getItemsCart(req,res) {
    // requesting user id
    const userId = req.user.id;
   
 try{
    const cart = await CartModel.findOne({
        user:userId
    }).populate("items.product","name price images slug category")

    if(!cart){
        return res.status(404).json({
           success:false,
           message:"Your cart is looking a little empty. Add something you love!" 
        })
    }

   return res.status(200).json({
    success:true,
    message:"Your cart has been loaded successfully.",
    cart
   })
 }catch(err){
   return res.status(409).json({
    success:false,
    message:"We couldn't load your cart. Please try again."
   },console.log(err))
 }
}

// update quantity 
async function updateItemsQuantity(req,res) {
    // requesting product id and quanitiy to increase
   const  productId  =  req.params.id
    const { quantity} = req.body
    

   try{
      // finding user full cart
const cart = await CartModel.findOne({
      user:req.user.id
}) 
  
//  finding the product
const findProduct = cart.items.find(item => item.product.toString() === productId)

if(!findProduct){
    return res.status(404).json({
        success:false,
        message:"This product isn't in your cart. Please refresh your cart and try again."
    })
} 

// Prevent invalid quantity
if (quantity < 1) {
  return res.status(400).json({
    success: false,
    message: "Quantity must be at least 1."
  });
}

//    adding the qyantity in product
   findProduct.quantity = Number(quantity)

//  total all price of products 
    cart.totalPrice = cart.items.reduce((total,item)=>{
    return total + (item.quantity * item.priceAtAddition)
 },0)
  
 await cart.save();
 return res.status(200).json({
    success:true,
    message:"Cart quantity updated successfully!",
    cart
 })
   }catch(err){
  return res.status(409).json({
    success:false,
    message:"We couldn't update the quantity. Please try again."
  },console.log(err))
   }  
}

// remove items from cart

async function removeCartItems(req,res) {
    //  requesting if from params
    const productId = req.params.id

    //  validating id
    if(!mongoose.Types.ObjectId.isValid(productId)){
        return res.status(409).json({
            success:false,
            message:"Invalid product reference. Please refresh your cart and try again."
        })
    } 

    try{
    //  checking cart exits 
       const cart = await CartModel.findOne({
        user:req.user.id
       })

    // if cart not exits return from here
    if(!cart){
       return res.status(404).json({
        success:false,
        message:"Your cart could not be found. Please refresh and try again."
       })  
    }   

    //  if cart exits then find the product
      const findProduct = cart.items.find(item => item.product.toString() === productId)
    
    //   if product not exits return from here
    if(!findProduct){
        return res.status(404).json({
            success:false,
            message:"This product is no longer in your cart."
        })
    }

     // if product exits filter out the product and remove it 
     const filterdProducts = cart.items.filter(item => item.product.toString() !== productId)
    
    //   saving items in cart

     cart.items = filterdProducts
    //   recalculating the price
     cart.totalPrice = cart.items.reduce((total,item)=>{
       return  total + (item.quantity * item.priceAtAddition)
     },0) 
    
    //  after total lets save these data in database
    await cart.save()
   
    //  returning the succses message
    return res.status(200).json({
        success:true,
        message:"Product removed from your cart successfully.",
        cart
    })
    }catch(err){
      return res.status(500).json({
        success:false,
        message:"fWe couldn't remove this product from your cart. Please try again."
      },console.log(err))
    }
}

// remove product from cart 
async function removeCart(req,res){
    try{
    //    find the user cart first 
    const cart = await CartModel.findOne({
        user:req.user.id
    })

    if (!cart) {
    return res.status(404).json({
        success: true,
        message: "We couldn't find your cart. Please refresh and try again."
    });
}
   if(cart.items.length === 0){
    return res.status(400).json({
        success:false,
        message:"Your cart is already empty."
    })
 }

    cart.items = []
    cart.totalPrice = 0

    await cart.save();

    return res.status(200).json({
        success:true,
        message:"All items have been removed from your cart.",
        cart
    })
    }catch(err){
    return res.status(500).json({
        success:false,
        message:"We couldn't clear your cart right now. Please try again."
    })
    }
}

module.exports = { AddToCart, getItemsCart, updateItemsQuantity,removeCartItems, removeCart }