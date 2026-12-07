const OrderModel =  require("../models/order.model")
const ProductModel =  require("../models/product.model")
const UserModel =  require("../models/users.model")
const CategoryModel =  require("../models/category.model")


async function getDashboard(req,res) {
    try{
   const totalOrders =  await OrderModel.countDocuments();
   const totalProducts =  await ProductModel.countDocuments();
   const totalUsers =  await UserModel.countDocuments({
    role:"customer"
   });
   const totalCategory =  await CategoryModel.countDocuments();
  
     const paidOnlineOrders = await OrderModel.find({
            paymentStatus: "Paid",
            paymentMethod: { $ne: "COD" }
        });


        // COD:
        // Count only when order is Delivered
        const deliveredCodOrders = await OrderModel.find({
            paymentMethod: "COD",
            orderStatus: "Delivered"
        });


        // Calculate online sales
        const onlineSales = paidOnlineOrders.reduce(
            (sum, order) => sum + order.totalPrice,
            0
        );


        // Calculate COD sales
        const codSales = deliveredCodOrders.reduce(
            (sum, order) => sum + order.totalPrice,
            0
        );


   // total sales
   const totalSales = onlineSales + codSales;
   
   // recent orders
   const recentOrders = await OrderModel.find().populate("user", "username").sort({createdAt:-1}).limit(5)
  
   const pendingOrders = await OrderModel.countDocuments({
  orderStatus: "Pending"
});

const PreparingOrders = await OrderModel.countDocuments({
  orderStatus: "Preparing"
});

const shippedOrders = await OrderModel.countDocuments({
  orderStatus: "Shipped"
});

const deliveredOrdersCount = await OrderModel.countDocuments({
  orderStatus: "Delivered"
});

 return res.status(200).json({
    success:true,
    message:"Dashboard data fetch succcesfully",
    totalOrders,
    totalProducts,
    totalUsers,
    totalCategory,
    totalSales,
    recentOrders,
    pendingOrders,
    PreparingOrders,
    shippedOrders,
    deliveredOrdersCount
 })

    }catch(error){
    return res.status(500).json({
        success:false,
        message:"Failed to fetch dashboard data",
        error:error
    })
    }
}

module.exports = { getDashboard };