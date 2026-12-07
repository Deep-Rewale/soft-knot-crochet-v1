const mongoose = require("mongoose")
const { type } = require("../validators/category.validator")

const userSchema = new mongoose.Schema({
    username:{
        type:String,
        required:true,
        unique:true,
        trim:true,
        minlength:3,
        maxlength:15
    },
    email:{
        type:String,
        required:true,
        trim:true,
        unique:true,
    },
    password:{
        type:String,
        required:true,
        minlength:8
    },
    role:{
        type:String,
        enum:["customer","admin"],
        default:"customer"
    },

    otp:{
        type:String,
        default:null
    },
    otpExpires:{
        type:Date,
        default:null
    },
    otpType:{
   type:String,
   enum:["register","login","forget"]
    },
    isVerified:{
        type:Boolean,
        default:false
    }
})

const usersModel = mongoose.model("Users",userSchema)

module.exports = usersModel

