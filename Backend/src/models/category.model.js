const mongoose = require("mongoose");

const categorySchema =  new mongoose.Schema({
   name:{
    type:String,
    unique:true,
    trim: true,
    required:true,
    minlength:1,
    maxlength:50,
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
   image:{
    type:String,
    required:true,
   },
   isActive:{
    type:Boolean,
    default:true,
   }
},
{
   timestamps:true
})
          
const CategoryModel = mongoose.model("category",categorySchema);

module.exports = CategoryModel;