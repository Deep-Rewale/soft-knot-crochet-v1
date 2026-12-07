const mongoose = require("mongoose")

const productSchema = new mongoose.Schema({
  name:{
    type:String,
    required:true,
    trim:true,
    minLength:3,
    maxLength:50
  },
  slug:{
    type:String,
    unique:true,
    trim: true,
    required:true,
    lowercase:true
   },
    description:{
    type:String,
    trim: true,
    required:true,
    minlength:5,
    maxlength:300
   },
   price:{
    type:Number,
    required:true,
    min:0
   },
   images:[{
     url:{
        type:String,
        required:true
     },
     fileId:{
        type:String,
        required:true
     }
    }],
  category:{
    type:mongoose.Schema.Types.ObjectId,
    ref:"category"
  },
  estimatedDeliveryDays:{
   type:Number,
   required:true, 
   min:1
  },
  isFeatured:{
   type:Boolean,
   default:false 
  },
  isActive:{
    type:Boolean,
    default:true
  },
},{
  timestamps:true
})

const ProductModel = mongoose.model("Products",productSchema)

module.exports = ProductModel;