const slugify = require("slugify");
const productSchema = require("../validators/product.validator")
const updateProductSchema = require("../validators/updateProduct.validator")
const ProductModel = require("../models/product.model")
const CategoryModel = require("../models/category.model")
const {uploadFile, deleteFile} = require("../services/storage.service");
const { default: mongoose } = require("mongoose");
const { success } = require("zod");

// get all products admin route
async function getAllProductsAdmin(req,res) {
     //  requesting the query frm url
 const page = Number(req.query.page) || 1
 const limit = Number(req.query.limit) ||  8

//  formula for pagination
const skip = (page - 1) * limit

   try{
     const allProducts = await ProductModel.find().populate("category","name slug").sort({
      createdAt:-1
     }).skip(skip).limit(limit)

   //  counting total produts exits
   const totalProducts = await ProductModel.countDocuments({
      isActive:true
   })
//    counting total pages 
const totalPages = Math.ceil(totalProducts / limit)

const hasNextPage = page < totalPages;
const hasPrevPage = page > 1;

     return res.status(200).json({
      success:true,
      message:"Products loaded successfully.",
      allProducts,
      currentPage:page,
      totalProducts,
      totalPages,
      limit,
      hasNextPage,
      hasPrevPage
     })
   }catch(err){
   return res.status(409).json({
      success:false,
      message:"Unable to load products right now. Please try again."
   })
   }
}



// creating the product 
async function createProduct(req,res){
    //  requested data from frontend
 const {name, description, price, estimatedDeliveryDays, category} = req.body;
 const images = req.files

//  checking data, came is valid or not
 const result = productSchema.safeParse({
    ...req.body,
 })

 if(!result.success){
    return res.status(409).json({
       success:false,
       error:result.error.issues ,
       message:"Please check the product details and make sure all required fields are valid."
    })
 }

 //  checking is the catgeroy exits or not 
  const exitingCategory = await CategoryModel.findById(category)
  if(!exitingCategory){
    return res.status(404).json({
        message:"The selected category doesn't exist. Please choose a valid category.",
    })
  }

// checking if image is uploaded or not if not return from here 
if(!images || images.length === 0){
 return res.status(409).json({
    message:"Please upload at least one image for this product."
 })
}

//  converting the file into a string
const uploadedImages = await Promise.all(
   images.map(async (image) =>{
    const result = await uploadFile(image.buffer.toString("base64"))

    return{
       url:result.url,
       fileId:result.fileId
   }
   })   
)

//  if data is correct then check product data already exits in our database
    const exitingProduct = await ProductModel.findOne({
        name
    })
//  if exits return from here
 if(exitingProduct){
    return res.status(409).json({
        message:"A product with this name already exists. Please choose a different name."
    })
 }
try{
//   if all conditons are true create the product srug
const slug = slugify(name,{
    lower:true,
    strict:true
})

//  creating product in databse 
 
const product = await ProductModel.create({
   name,
   description,
   images:uploadedImages,
   price,
   category,
   slug:slug,
   estimatedDeliveryDays
})

//  if product is created send response
 
return res.status(201).json({
    success:true,
    message:"Product added to your store successfully!",
    product
})
}catch(err){
  return res.status(409).json({
    message:"We couldn't create this product right now. Please try again.",
    err
  })
}

}

//  get all products

async function getAllProducts(req,res){
   //  requesting the query frm url
 const page = Number(req.query.page) || 1
 const limit = Number(req.query.limit) ||  8

//  formula for pagination
const skip = (page - 1) * limit

   try{
     const allProducts = await ProductModel.find({
       isActive:true
     }).populate("category","name slug").sort({
      createdAt:-1
     }).skip(skip).limit(limit)

   //  counting total produts exits
   const totalProducts = await ProductModel.countDocuments({
      isActive:true
   })
//    counting total pages 
const totalPages = Math.ceil(totalProducts / limit)

const hasNextPage = page < totalPages;
const hasPrevPage = page > 1;

     return res.status(200).json({
      success:true,
      message:"Products loaded successfully.",
      allProducts,
      currentPage:page,
      totalProducts,
      totalPages,
      limit,
      hasNextPage,
      hasPrevPage
     })
   }catch(err){
   return res.status(409).json({
      success:false,
      message:"We couldn't load products right now. Please try again."
   })
   }
}

//  get single product

async function getSingleProduct(req,res){
//  getting id from params 
   const productSlug = req.params.slug;
 
//    //  checking id is valid or not
//  if(!mongoose.Types.ObjectId.isValid(productId)){
//    return res.status(400).json({
//       success:false,
//       message:"invalid id"
//    })
//  }

//  if id is valid get the data
try{
 const product = await ProductModel.findOne({slug: productSlug}).populate("category", "name slug");
//  if error or not found

if (!product) {
    return res.status(404).json({
        success: false,
        message: "This product couldn't be found. It may have been removed from the store."
    });
}

// sending response 
 return res.status(200).json({
   success:true,
   message:"Product details loaded successfully.",
   product
 })
// if any error catch the error and send these response
}catch(err){
 return res.status(409).json({
   success:false,
   message:"We couldn't load this product right now. Please try again."
 })
}
}

//  updating product
async function updateProduct(req,res){
   // getting id from params
   const productId = req.params.id

   // getting user input from frontend body 
   const { name, description, price, estimatedDeliveryDays,  category, } = req.body;
   const images = req.files;
   const replaceIndex = Number(req.body.replaceIndex);
  

//   checking if id used is vaild or not
  if(!mongoose.Types.ObjectId.isValid(productId)){
  return res.status(400).json({
   message:"Invalid product reference. Please refresh the page and try again."
  })
  }

   //  checking data, came is valid or not
 const result = updateProductSchema.safeParse({
    ...req.body,
 })
 if(!result.success){
    return res.status(409).json({
       success:false,
       error:result.error.issues,
       message:"Please check the product details and make sure all fields are valid."
    })
 }

//  update the product with id
try{
   const product = await ProductModel.findById(productId)
  
   // if files updation comes then lets generate the url of file to store in database
   

  if(images && images.length > 0){

    const oldImage = product.images[replaceIndex];

    await deleteFile(oldImage.fileId);

    const uploaded = await uploadFile(
        images[0].buffer.toString("base64")
    );

    product.images[replaceIndex] = {
        url: uploaded.url,
        fileId: uploaded.fileId
    };
}
   // if name requested
   if(name){
     product.name = name,
     product.slug = slugify(name,{
       lower:true,
       strict:true
     })
   }
   // if description requested
   if(description){
      product.description = description
   }

   // if price requested
   if(price){
      product.price = price
   }

//  if estimatedDeliveryDays requested
  if(estimatedDeliveryDays){
   product.estimatedDeliveryDays = estimatedDeliveryDays
  }

  if( category){
   product.category =  category
  }
  const updatedProduct = await product.save()
   
  return res.status(200).json({
   success:true,
   message:"Product updated successfully!",
   updatedProduct
  })
}catch(err){
  return res.status(409).json({
   success:false,
   message:"We couldn't update this product right now. Please try again.",
   err
  }, console.log(err))
}

}

// product status
async function productStatus(req,res){
   // getting id from params
   const { id }  = req.params;

   //  getting user request
   const {isActive} = req.body;

//   check id is valild or not
   if(!mongoose.Types.ObjectId.isValid(id)){
      return res.status(400).json({
         success:false,
         message:"Invalid product reference. Please refresh the page and try again."
      })
   }

   // if all condtions are good update the data
 try{
  const product = await ProductModel.findByIdAndUpdate(id,{
      isActive:isActive // replacing the data admin requested
   })
  
   return res.status(200).json({
      success:true,
      message:"Product visibility updated successfully!",
      product
   })
 }catch(err){
 return res.status(409).json({
   success:false,
   message:"We couldn't update the product status right now. Please try again.",

 }, console.log(err))
 }
}

//  featured 
async function featuredProducts(req,res) {
     // getting id from params
   const { id }  = req.params;

   //  getting user request
   const {isFeatured} = req.body;

//   check id is valild or not
   if(!mongoose.Types.ObjectId.isValid(id)){
      return res.status(400).json({
         success:false,
         message:"Invalid product reference. Please refresh the page and try again."
      })
   }
try{
  const product = await ProductModel.findByIdAndUpdate(id,{
      isFeatured:isFeatured // replacing the data admin requested
   })

   return res.status(200).json({
      success:true,
      message:isFeatured ? "Product marked as featured." : "Product removed from featured.",
      product
   })
 }catch(err){
 return res.status(409).json({
   success:false,
   message:"We couldn't update the featured status right now. Please try again.",

 }, console.log(err))
 }

} 

// get product with search
async function searchProducts(req,res) {
   //  getting searched query 
    const search = req.query.q
   
    try{
     const searchProducts = await ProductModel.find({
      name:{
         $regex:search,
         $options:"i"
      },
         isActive:true
      
     })

     if(searchProducts.length === 0){
      return res.status(404).json({
         success:false,
         message:"No products found matching your search. Try a different keyword."
      })
     }

     return res.status(200).json({
      success:true,
      message:"Search results loaded successfully.",
      searchProducts
     })
    }catch(err){
     return res.status(409).json({
      success:false,
      message:"We couldn't search for products right now. Please try again."
     },console.log(err))
    }
 
}

// get filter product according to category

async function filterProducts(req,res) {
   // getting filter products query
   const { category } =req.query  

   // //  validating category id
   // if(!mongoose.Types.ObjectId.isValid(category)){
   //    return res.status(409).json({
   //       success:false,
   //       message:"Invalid id"
   //    })
   // }

  try{
   // checking is category exits 
    const Category = await CategoryModel.findOne({
  slug: category,
  isActive: true
});
   //   if not return these message
    if(!Category){
      return res.status(404).json({
         success:false,
         message:"This category is unavailable or may have been removed from the store."
      })
    }

   //  find the products according to category
   const filterProducts = await ProductModel.find({
      category: Category._id,
      isActive:true
   }).populate("category", "name")
  
   if(filterProducts.length === 0){
      return res.status(404).json({
         success:false,
         message:"No products are available in this category right now. Please explore other collections."
      })
   }
   return res.status(200).json({
      success:true,
      message:"Category products loaded successfully.",
      filterProducts
   })
  }catch(err){
 return res.status(409).json({
   success:false,
   message:"We couldn't load products for this category right now. Please try again."
 }, console.log(err))
  } 
}

// get featured products 
async function getFeaturedProducts(req,res) {
   try{
    const product = await ProductModel.find({
      isFeatured:true,
      isActive:true
    }).sort({
      createdAt:-1
    })

    if(product.length === 0){
      return res.status(404).json({
         success:false,
         message:"No featured products are available right now."
      })
    }

   return res.status(200).json({
      success:true,
      message:"Featured products loaded successfully.",
      product
   })
   }catch(err){
     return res.status(500).json({
      success:false,
      message:"We couldn't load featured products right now. Please try again."
     })   
   }
}



module.exports = { createProduct, getAllProducts, getSingleProduct, updateProduct, productStatus, featuredProducts,searchProducts, filterProducts, getFeaturedProducts ,getAllProductsAdmin}