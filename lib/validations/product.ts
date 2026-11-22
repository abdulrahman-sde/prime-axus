import { z } from "zod";
import { HOME_SUBCATEGORIES } from "@/lib/category-tree";

export const MAX_IMAGE_SIZE = 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const CATEGORIES = [...HOME_SUBCATEGORIES] as const;

export const MAX_EXTRA_IMAGES = 2;

export const PRODUCT_SIZES = ["S", "M", "L"] as const;

const productFields = {
  name: z
    .string()
    .trim()
    .min(1, "Product title is required")
    .max(120, "Title must be under 120 characters"),
  description: z
    .string()
    .max(2000, "Description must be under 2000 characters")
    .optional()
    .default(""),
  type: z
    .string()
    .max(120, "Type must be under 120 characters")
    .optional()
    .default(""),
  category: z
    .enum(CATEGORIES, { error: "Select a category" })
    .optional(),
  sizes: z
    .array(z.enum(PRODUCT_SIZES), { error: "Invalid size selected" })
    .optional()
    .default([]),
  price: z.coerce
    .number({ error: "Enter a valid price" })
    .positive("Enter a valid price")
    .finite("Enter a valid price"),
  stock: z
    .union([
      z.number({ error: "Enter a valid stock quantity" }).int().min(0, "Stock can't be negative"),
      z.null(),
    ])
    .optional(),
  status: z.enum(["active", "draft"]),
  featured: z.boolean().optional().default(false),
  discountPercent: z
    .union([
      z
        .number({ error: "Enter a whole number" })
        .int("Discount must be a whole number")
        .min(1, "Discount must be between 1% and 90%")
        .max(90, "Discount must be between 1% and 90%"),
      z.null(),
    ])
    .optional()
    .default(null),
};

// Only images we uploaded to Cloudinary may be attached to a product.
const cdnUrlSchema = z
  .string()
  .url("Invalid image URL")
  .refine(
    (u) => u.startsWith("https://res.cloudinary.com/"),
    "Image must be uploaded through the dashboard",
  );

const imageFileSchema = z
  .instanceof(File)
  .refine((file) => file.size <= MAX_IMAGE_SIZE, "Image must be 1MB or smaller")
  .refine(
    (file) => ALLOWED_IMAGE_TYPES.includes(file.type),
    "Unsupported type. Use JPG, PNG, or WebP.",
  );

export const productFormSchema = z.object({
  ...productFields,
  image: z
    .instanceof(File)
    .refine((file) => file.size <= MAX_IMAGE_SIZE, "Image must be 1MB or smaller")
    .refine(
      (file) => ALLOWED_IMAGE_TYPES.includes(file.type),
      "Unsupported type. Use JPG, PNG, or WebP.",
    )
    .optional(),
  extraImages: z.array(imageFileSchema).max(MAX_EXTRA_IMAGES).optional().default([]),
});

export const createProductSchema = z.object({
  ...productFields,
  imageUrl: cdnUrlSchema.optional().or(z.literal("")),
  imageUrls: z
    .array(cdnUrlSchema)
    .max(MAX_EXTRA_IMAGES)
    .optional()
    .default([]),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
