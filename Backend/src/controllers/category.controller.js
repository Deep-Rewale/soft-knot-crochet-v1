const slugify = require('slugify')
const categorySchema = require("../validators/category.validator")
const { json, success } = require('zod')
const CategoryModel = require("../models/category.model")
const { uploadFile } = require("../services/storage.service")
const mongoose = require("mongoose")

// creating category
async function createCategory(req,res){
    // getting user data 
  const image = req.file
  const {name, description} = req.body
//   getting file url and converting to base 64 string
const fileUrl = await uploadFile(image.buffer.toString("base64"))
//   checking data sended is valid or not 
 const result = categorySchema.safeParse({
    ...req.body,
    image:fileUrl.url
 })
 if(!result.success){
    return res.status(409).json({
        success:false,
        error:result.error.issues,
        message:"Please check the category details and make sure all required fields are valid."
    },console.log(error))
 }

//   if yes then go a head and check if the catogry alreay exits
  const exitingCategory = await CategoryModel.findOne({
    name
  }) 
//   if exits then return the error message
  if(exitingCategory){
    return res.status(409).json({
        success:false,
        message:"A category with this name already exists. Please choose a different name."
    })
  }
//    if all conditon is good, create the category
try{
//    before creating category lets create slug
const slug = slugify(name,{
    lower:true,
    strict:true
})
//  now creating catogery
const category = await CategoryModel.create({
    name,
    slug,
    description,
    image:fileUrl.url
})

return res.status(201).json({
    message:"Category created successfully!",
    category
})

}catch(err){
 return res.status(409).json({
    message:"We couldn't create the category right now. Please try again.",
    
 },console.log(err))
}
}
// get all category
async function getAllCategory(req,res){
  try{
   const category = await CategoryModel.find({
    isActive:true
   }).sort({
    createdAt:-1
   })
   if(!category){
    return res.status(401).json({
      success:false,
      message:"No categories are available right now."
    })
   }

   res.status(200).json({
    message:"Categories loaded successfully.",
    category
   })
  }catch(err){
  return res.status(409).json({
    message:"Unable to load categories right now. Please try again.",
    err
  })
  }
}
// get single category
async function getSingleCategory(req,res){
  // getting id from params to find it
 const categoryId = req.params.id

 // Check if ObjectId is valid
  if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category reference. Please check the category and try again.",
    });
  }

try{
  const category = await CategoryModel.findById(categoryId)

 if(!category){
  return res.status(404).json({
    message:"This category doesn't exist or may have been removed."
  })
 }
 return res.status(200).json({
   success: true,
  message:"Category details loaded successfully.",
  category
 })
}catch(err){
return res.status(500).json({
  message:"Unable to load category details right now. Please try again.",
  err
})
}
}

//  update category

async function updateCategory(req,res){
  // first get the id from params
  const categoryId = req.params.id

  // getting req body from frontend
  const {name,description} = req.body
  const file = req.file 

  //   getting file url and converting to base 64 string
 let fileUrl 
//  if file is there then only convert it to base64 string
 if(file){
  fileUrl = await uploadFile(file.buffer.toString("base64"))
 }


//  checking is id is valid or not if not throw these error
   if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category reference. Please check the category and try again.",
    });
  }
  //  if id valid check id in database
try{
  const category = await CategoryModel.findById(categoryId) 
  if(!category){
    return res.status(404).json({
      message:"This category doesn't exist or may have been removed."
    })
  }
  // if yes then do updation 
  if(name){
   category.name = name;
   category.slug = slugify(name,{
     lower:true,
     strict:true
   })
  }

  if(description){
    category.description = description
  }
  if(file){
    category.image = fileUrl.url
  }
  const updatedCategory = await category.save();

  return res.status(200).json({
    message:"Category updated successfully!",
    success:true,
    updatedCategory 
  })
}  catch(err){
  res.status(409).json({
    message:"We couldn't update the category right now. Please try again.",
    success:false
  })
}
}

//  delete category

async function deleteCategory(req,res){
  const categoryId = req.params.id
  const { isActive } = req.body
  //  checking is id is valid or not if not throw these error
   if (!mongoose.Types.ObjectId.isValid(categoryId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid category reference. Please check the category and try again.",
    });
  }

  try{
    // find the data by id
    const category = await CategoryModel.findById(categoryId)
    // updating the data 
    category.isActive = isActive
    await category.save()

      return res.status(200).json({
      success:true,
      message:category.isActive ? "Category activated successfully!": "Category deactivated successfully."
    })
    
  }catch(err){
   return res.status(400).json({
    message:"Unable to update the category status. Please try again.",
    
   },console.log(err))
  }
}

// admin fetch category 
async function adminFetchCategory(req,res) {
    try{
   const category = await CategoryModel.find().sort({
    createdAt:-1
   })
   if(!category){
    return res.status(401).json({
      success:false,
      message:"No categories have been created yet."
    })
   }

   res.status(200).json({
    message:"Categories loaded successfully.",
    category
   })
  }catch(err){
  return res.status(409).json({
    message:"Unable to load categories right now. Please try again.",
    err
  })
  }

}




module.exports = {createCategory, getAllCategory, getSingleCategory, updateCategory, deleteCategory ,adminFetchCategory}