const usersModel = require("../models/users.model")
const jwt = require("jsonwebtoken")
const bcrypt = require("bcrypt")
const sendEmail =  require("../utils/sendEmail")
const sendOtp =  require("../services/otp.service")
const sendForgetOtp = require("../services/forgetOtp.service")
const { success } = require("zod")


// register user
async function registerUser(req,res){
    const { username, email, password, role="customer" } = req.body
    
     const isUserAlreadyExists = await usersModel.findOne({
        $or:[
         {username},
         {email}
        ]
     })
     
     if(isUserAlreadyExists){
        return res.status(409).json({
            success:false,
            message:"That username or email is already registered. Please use different details."
        })
     }
       
     const hashPassword = await bcrypt.hash(password,10)
     try{ 
       const user = await usersModel.create({
         username,
         email,
         password:hashPassword,
         role
       })

     await sendOtp(user) 

 return res.status(201).json({
    success: true,
    message: "Account created successfully! Please verify your email using the OTP we sent."
});



     }catch(err){
         console.log("error while regsitering user:",err)
     }
}

//  login user
async function loginUser(req,res){
   // getting user data from frontend
   const { identifier, password }  =  req.body; 
   
   const user = await usersModel.findOne({
      $or:[
         {username: identifier},
         {email : identifier}
      ]
   })
  if(!user){
   return res.status(401).json({
      message:"No account found with that username or email."
   })
  } 

     if(!user.isVerified){
      return res.status(400).json({
         success:false,
         message:"Please verify your email address before logging in."
      })
   }
  try{
   // checking user password
   const checkingPassword = await bcrypt.compare(password,user.password)
   if(!checkingPassword){
      return res.status(401).json({
         message:"Incorrect password. Please check your password and try again."
      })
   }
    await sendOtp(user)
    
    return res.status(200).json({
      success:true,
      message:"Login verification code sent to your email successfully.",
      email:user.email
    })

    
   //  if(checkingPassword){
   //    // creating token for user
   //    const token = jwt.sign({
   //       id: user._id,
   //       role: user.role
   //    },process.env.JWT_KEY);
  


   //    // sending token to the user
   //     res.cookie("cookieToken",token)
   //   res.status(200).json({
   //    message:"user login succsesfully",
   //    user
   //   }) 
   //  }
  }catch(err){
 console.log("error while login user:",err)
  }
}

// logout user
async function logoutUser(req,res){
   //  requesting cookie
   const token = req.cookies.cookieToken;
   
   if(!token){
      return res.status(401).json({
         message:"You are already logged out. Please log in to continue."
      })
   }
    try{
    // verifying cookie 
    const decode = jwt.verify(token, process.env.JWT_KEY)
     res.clearCookie("cookieToken")
     res.status(200).json({
      message:"You have been logged out successfully."
     })
    }catch(err){
    console.log("error while logout:")
    res.status(404).json({
      message:"Your session has expired. Please log in again."
    })
    }
}

//  User details
async function userDetails(req,res){
   try{
    const user = await usersModel.findById(req.user.id).select("-password -otp -otpExpires")
   
     if (!user) {
            return res.status(404).json({
                success: false,
                message: "We couldn't find your account. Please log in again."
            });
        }

   res.status(200).json({
      success:true,
      message:"Account details loaded successfully.",
      user
   })
   }catch(err){
 return res.status(401).json({
  message:"Unable to load your account details. Please try again."
 })
   }

}


async function veirfyOtp(req,res){
   const {email, otp} = req.body
  
   // finding user by email
   const findUser =  await usersModel.findOne({email})
   // if user exits
   if(!findUser){
    return res.status(404).json({
      success:false,
      message:"We couldn't find an account with this email address. Please check your email and try again."
    })
   }
   
   
   if(findUser.otp !== otp){
     return res.status(404).json({
      success:false,
      message:"The verification code is incorrect. Please check it and try again."
     }) 
   }

   if(new Date() > findUser.otpExpires){
      return res.status(409).json({
         success:false,
         message:"Your verification code has expired. Please request a new code."
      })    
   }
   // changing is verifed to true if all conditions matches
    findUser.isVerified =  true
     
    // reseting the otp and expiring to empty
    findUser.otp = null
    findUser.otpExpires = null

    await findUser.save()
    
    //    creating jwt key for cokkie
       const token = jwt.sign({
        id: findUser._id,
        role:findUser.role
       }, process.env.JWT_KEY,{
         expiresIn:"7d"
       })
    //    sending cookie to the user
       res.cookie("cookieToken",token,{
       httpOnly:true,
       secure:false,
       sameSite:"lax",
       maxAge:7 * 24 * 60 * 60 * 1000
       })

    return res.status(200).json({
      success:true,
      message:"Email verified successfully! Your account is now verified."
    })
}

async function verifyLoginOtp(req,res) {
   const {email, otp} = req.body

   // finding user by email
   const user =  await usersModel.findOne({email})

   // if user not exits register
   if(!user){
      return res.status(404).json({
         success:false,
         message:"We couldn't find an account with this email address. Please check your email and try again."
      })
   }
   // checking otp is correct or not
   if(user.otp !== otp){
      return res.status(404).json({
         success:false,
         message:"The verification code is incorrect. Please check it and try again."
      })
   }

// checking otp expired or not
if(new Date() > user.otpExpires){
   return res.status(404).json({
      success:false,
      message:"Your verification code has expired. Please request a new code."
   })
}
   // reseting the otp and expire otp slots
   user.otp = null
   user.otpExpires =null 

   await user.save()

   // creating the cokkie 
   const token  = jwt.sign({
      id:user._id,
      role:user.role
   },process.env.JWT_KEY,{
       expiresIn:"7d"
   })

   res.cookie("cookieToken",token,{
       httpOnly:true,
       secure:false,
       sameSite:"lax",
       maxAge:7 * 24 * 60 * 60 * 1000
       })

     return res.status(200).json({
  success: true,
  message: "Welcome back! You have logged in successfully."
});
}

async function forgetPasswordEmailSend(req,res) {
  const { email }  = req.body;


 try{
 // finding user by email
  const user =  await usersModel.findOne({email})
  
// if not user found send the message 
  if(!user){
   return res.status(404).json({
      success:false,
      message:"We couldn't find an account with that email address. Please check your email or create an account."
   })
  }
 
  await sendForgetOtp(user)
   
  return res.status(200).json({
  success:true,
  message:"Password reset code sent successfully. Please check your email."
  })
 }catch(error){
 return res.status(409).json({
   success:false,
   message:"We couldn't send your password reset code right now. Please try again later."
 })
 }

}

async function verifyForgetOtp(req,res) {
    const {email,otp,newPassword} =  req.body
    
    try{
     // finding user by email
    const user = await usersModel.findOne({email})
    
    if (!user) {
  return res.status(400).json({
    success: false,
    message: "We couldn't find an account with this email address. Please check your email and try again."
  });
}
    // checking otp entered is correct or not
    if(user.otp !== otp){
      return res.status(400).json({
         success:false,
         message:"The verification code is incorrect. Please check it and try again."
      })
   }
  
   // checking otp expired or not
if(new Date() > user.otpExpires){
   return res.status(400).json({
      success:false,
      message:"Your password reset code has expired. Please request a new code."
   })
}
// creating new password
const hashPassword = await bcrypt.hash(newPassword,10)

user.password = hashPassword

user.otp = null;
user.otpExpires = null

await user.save()

return res.status(200).json({
   success:true,
   message:"Your password has been reset successfully. You can now log in with your new password."
})

    }catch(error){
    return res.status(409).json({
      success:false,
      message:"We couldn't reset your password right now. Please try again later."
    }) 
    }
}

module.exports = { registerUser, loginUser, logoutUser, userDetails, veirfyOtp, verifyLoginOtp, forgetPasswordEmailSend, verifyForgetOtp }