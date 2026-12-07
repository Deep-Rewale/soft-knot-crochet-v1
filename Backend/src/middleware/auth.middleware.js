const jwt = require("jsonwebtoken")

// user auth
 function authUser(req,res,next){
    // requesting cookie
    const token = req.cookies.cookieToken
    // checking is cokkie exists
    if(!token){
        return res.status(401).json({
            message:"Please log in to access this page."
        })
       }
    //    if yes then verify
 try{
    // verifying cookie
  const decoded = jwt.verify(token,process.env.JWT_KEY)
//   storing data in user variable from decoded
  req.user = decoded
  next()
 }catch(err){
 return res.status(401).json({
   message:"Your session has expired or is invalid. Please log in again."   
 })
 }
}

// admin auth
function authAdmin(req,res,next){
  // requesting cookie
    const token = req.cookies.cookieToken
    // checking is cokkie exists
    if(!token){
        return res.status(401).json({
            message:"Please log in to access the admin panel."
        })
       }
    //    if yes then verify
    try{
     const decoded = jwt.verify(token,process.env.JWT_KEY)
    // checking is these cookie exits with admin role or not 
    
     if(decoded.role !== "admin"){
      return res.status(401).json({
        message:"Access denied. You don't have permission to access the admin panel."
      })
     }
    //  if yes proccesd forward
     next();
    }catch (err){
      return res.status(401).json({
        message:"Your session is invalid or expired. Please log in again."
      })
    }
}

module.exports = { authUser, authAdmin};