const express = require("express");
const productController = require("../controllers/product.controller")

const Router = express.Router();

// get all products
Router.get("/products", productController.getAllProducts )

//  get products by search
Router.get("/product/search", productController.searchProducts)

//  get products according to category
Router.get("/product/filter", productController.filterProducts)

// get fetured products 
Router.get("/products/featured", productController.getFeaturedProducts)
// get product by slug
Router.get("/product/:slug", productController.getSingleProduct)


module.exports = Router