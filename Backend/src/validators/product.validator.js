const { z } = require("zod")

const productSchema = z.object({
   name:z
       .string()
       .min(2, "Product name must be at least 2 characters.")
       .max(50, "Product name cannot exceed 50 characters."),
   
   description: z
        .string()
        .min(5, "Description must be at least 5 characters.")
        .max(300, "Description cannot exceed 300 characters."),
   
    price: z
        .coerce.number()
        .positive("Price must be greater than 0."),
    
    category: z
    .string()
    .min(1, "Category is required."),
 
   estimatedDeliveryDays:z
     .coerce.number()
     .min(1,"delivery days should be at least 1"),

})

module.exports = productSchema;