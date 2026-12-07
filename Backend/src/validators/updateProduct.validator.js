const { z } = require("zod")

const updateProductSchema = z.object({
    name: z.string().min(2).max(50).optional(),

    description: z.string().min(5).max(300).optional(),

    price: z.coerce.number().positive().optional(),

    category: z.string().optional(),

    estimatedDeliveryDays: z.coerce.number().min(1).optional()
});

module.exports = updateProductSchema;