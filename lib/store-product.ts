import type { Product } from "@/lib/generated/prisma/client";
import type { StoreProduct } from "@/types";
import { salePrice } from "@/lib/pricing";

/** Maps a database product to what the storefront shows. `price` is what the customer pays. */
export function toStoreProduct(p: Product): StoreProduct {
  const discountPercent = p.discountPercent ?? null;
  const base = p.price.toNumber();
  return {
    id: p.id,
    name: p.name,
    description: p.description,
    type: p.type,
    category: p.category,
    sizes: p.sizes,
    price: salePrice(base, discountPercent),
    originalPrice: discountPercent ? base : null,
    discountPercent,
    stock: p.stock,
    image: p.image,
    images: p.images ?? [],
  };
}
