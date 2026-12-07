const express = require("express");
const categoryController = require("../controllers/category.controller")
const productController = require("../controllers/product.controller")
const authControllers = require("../middleware/auth.middleware")
const orderController = require("../controllers/order.controller")
const dashboardController =  require("../controllers/dashboard.controller")
const multer = require("multer")

const upload = multer({
    storage: multer.memoryStorage()
})
const Router = express.Router();

//  create category 

Router.get("/category", authControllers.authAdmin, categoryController.adminFetchCategory)

Router.post("/create-category", authControllers.authAdmin, upload.single("image") ,categoryController.createCategory)

Router.patch("/category/:id", authControllers.authAdmin, upload.single("image"), categoryController.updateCategory)

Router.patch("/category/:id/status", authControllers.authAdmin, categoryController.deleteCategory)


//  create products

Router.post("/create-product", authControllers.authAdmin, upload.array("images"), productController.createProduct )

// get all products admin only while thae status is true or false 
Router.get("/products", authControllers.authAdmin, productController.getAllProductsAdmin)

// get all orders placed by customer to admin
Router.get("/orders" ,authControllers.authAdmin, orderController.getAllOrdersAdmin )

// dashboard data show to admin 
Router.get("/dashboard", authControllers.authAdmin, dashboardController.getDashboard )
//  update products


Router.patch("/product/:id", authControllers.authAdmin, upload.array("images"), productController.updateProduct)

// update status of product
Router.patch("/product/:id/status", authControllers.authAdmin, productController.productStatus)

// update status of featured
Router.patch("/product/:id/featured", authControllers.authAdmin, productController.featuredProducts)

// updating order status
Router.patch("/order/:id/status", authControllers.authAdmin, orderController.orderStatusUpdate)

module.exports = Router;