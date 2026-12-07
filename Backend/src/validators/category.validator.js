const { z } = require("zod");

const categorySchema = z.object({
  name:z
      .string()
      .min(2, "Category name must be at least 2 characters.")
      .max(50, "Category name cannot exceed 50 characters."),

 description: z
        .string()
        .min(5, "Description must be at least 5 characters.")
        .max(300, "Description cannot exceed 300 characters."),

image:z
     .string()
     .url("Image must be a valid URL.")
})

module.exports = categorySchema;