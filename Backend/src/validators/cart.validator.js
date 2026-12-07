const { z } = require("zod")

const cartValidation = z.object({


    product:z
           .string()
           .min(1, "Product ID is required."),
   
    quantity:z
          .coerce.number()
          .min(1, "Quantity must be at least 1")
})


module.exports = cartValidation