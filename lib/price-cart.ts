import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { shippingFor } from "@/constants/policies";
import { salePrice } from "@/lib/pricing";

export const itemsSchema = z
  .array(
    z.object({
      productId: z.string().min(1).max(64),
      size: z.string().max(60).nullable(),
      qty: z.number().int().min(1).max(50),
    }),
  )
  .min(1)
  .max(100);

/** Loose international phone check: 7-15 digits, optional leading +. */
export const phoneSchema = z
  .string()
  .trim()
  .max(30)
  .regex(/^\+?[0-9 ()\-.]+$/, "Enter a valid phone number")
  .refine((v) => {
    const digits = v.replace(/\D/g, "").length;
    return digits >= 7 && digits <= 15;
  }, "Enter a valid phone number");

/** Prices the cart from the database. The browser never supplies amounts. */
export async function priceCart(rawItems: unknown) {
  const items = itemsSchema.parse(rawItems);
  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) }, status: "ACTIVE" },
  });
  const byId = new Map(products.map((p) => [p.id, p]));
  let subtotal = 0;
  const lines = items.map((item) => {
    const product = byId.get(item.productId);
    if (!product)
      throw new Error("An item in your cart is no longer available");
    if (product.stock !== null && product.stock < item.qty) {
      throw new Error(`${product.name} does not have enough stock`);
    }
    const price = salePrice(product.price.toNumber(), product.discountPercent);
    subtotal += price * item.qty;
    return { product, item, price };
  });
  const shipping = shippingFor(subtotal);
  return {
    lines,
    shipping,
    subtotal: Math.round(subtotal * 100) / 100,
    total: Math.round((subtotal + shipping) * 100) / 100,
  };
}
