const express = require("express");
const authControllers = require("../controllers/auth.controllers")
const authMiddleware = require("../middleware/auth.middleware")

const Router = express.Router();
 
Router.post("/register", authControllers.registerUser)
Router.post("/login",authControllers.loginUser)
Router.post("/logout", authControllers.logoutUser)
Router.get("/me", authMiddleware.authUser , authControllers.userDetails)
Router.post("/verify-otp", authControllers.veirfyOtp)
Router.post("/verify-otp-login", authControllers.verifyLoginOtp)
Router.post("/send-forget-otp", authControllers.forgetPasswordEmailSend)
Router.post("/verify-forget-otp",authControllers.verifyForgetOtp)
module.exports = Router

