const express = require("express")
const authMiddleware = require("../middleware/auth.middleware")
const orderController = require("../controllers/order.controller")

const Router = express.Router()

// creating the order
Router.post("/orders", authMiddleware.authUser, orderController.createOrder)

// getting the order
Router.get("/orders", authMiddleware.authUser, orderController.getAllOrders )

// cancelling the order
Router.post("/order/:id/cancel", authMiddleware.authUser, orderController.cancelOrder)

// getting single order
Router.get("/order/:id", authMiddleware.authUser, orderController.getSingleOrder)



module.exports = Router