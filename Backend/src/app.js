const express = require("express")
const cors = require("cors")
const cookieParser = require("cookie-parser")
const authRoutes = require("../src/routes/auth.routes")
const adminRoutes = require("../src/routes/admin.routes")
const categoryRoutes = require("../src/routes/category.routes")
const productRoutes = require("../src/routes/product.routes")
const cartRoutes = require("../src/routes/cart.routes")
const orderRoutes = require("../src/routes/order.routes")
const paymentRoutes = require("../src/routes/payment.routes")
const addressRoutes =require("../src/routes/address.routes")

const app = express();
app.use(cors({
    origin: process.env.URL_ACCESS || "http://localhost:5173",
    credentials:true
}))
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser())


app.use("/api/auth", authRoutes)
app.use("/api/auth/admin", adminRoutes )
app.use("/api", categoryRoutes)
app.use("/api", productRoutes)
app.use("/api", cartRoutes)
app.use("/api", orderRoutes)
app.use("/api/payment", paymentRoutes)
app.use("/api/addresses", addressRoutes)

module.exports = app;
