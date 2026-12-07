const express = require("express")
const categoryController = require("../controllers/category.controller")

const  Router = express.Router()
 
Router.get("/category", categoryController.getAllCategory)
Router.get("/category/:id",categoryController.getSingleCategory)

module.exports = Router;