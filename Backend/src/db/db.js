const mongoose = require("mongoose")

const connectDB = async ()=>{
   try{
       await mongoose.connect(process.env.MONGOOSE_URL) 
       console.log("Database connected successfully")
   }catch(err){
      console.log("error while connecting databse:",err)
   }
}

module.exports = connectDB;