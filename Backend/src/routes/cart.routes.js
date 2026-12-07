const express = require("express")
const authMiddleware = require('../middleware/auth.middleware')
const cartController = require("../controllers/cart.controller")

const Router =  express.Router();
// add items in cart
Router.post("/cart", authMiddleware.authUser, cartController.AddToCart)
// get all items in cart
Router.get("/cart", authMiddleware.authUser,  cartController.getItemsCart)
// remove the cart
Router.delete("/cart/remove", authMiddleware.authUser, cartController.removeCart)
// update items quantity
Router.post("/cart/item/:id", authMiddleware.authUser, cartController.updateItemsQuantity)

// remove  product from cart
Router.delete("/cart/item/:id", authMiddleware.authUser, cartController.removeCartItems)

module.exports = Router