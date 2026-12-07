const express = require("express")
const authMiddleware =  require("../middleware/auth.middleware")
const addressController = require("../controllers/address.controller")

const Router = express.Router()

Router.post("/", authMiddleware.authUser, addressController.addAddress )
Router.get("/", authMiddleware.authUser, addressController.getAddresses)
Router.put("/:id", authMiddleware.authUser, addressController.updateAddress)
Router.delete("/:id", authMiddleware.authUser, addressController.deleteAddress)
Router.patch("/:id/default", authMiddleware.authUser, addressController.setDefaultAddress)

module.exports = Router