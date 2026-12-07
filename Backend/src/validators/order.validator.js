const { z } = require("zod")

const orderValidation = z.object({
         shippingAddress: z.object({
  fullName: z.string().min(2),
  phoneNumber: z.string().length(10),
  address: z.string().min(10),
  city: z.string().min(2),
  state: z.string().min(2),
  country: z.string().min(2),
  pincode: z.string().min(6).max(6),
}),
        
      paymentMethod:z.enum([
         "COD",
         "UPI",
         "CARD",
         "Net Banking"
      ])
    
    })     


module.exports = orderValidation;