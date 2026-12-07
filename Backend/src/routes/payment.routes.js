const express = require("express")
const paymentController = require("../controllers/payment.controller")
const authMiddleware = require("../middleware/auth.middleware")

const Router = express.Router()

Router.post("/create-order",authMiddleware.authUser,paymentController.createRazorpayOrder)
Router.post("/verify",authMiddleware.authUser,paymentController.verifyPayment)


module.exports = Router
