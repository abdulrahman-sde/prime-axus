"use server";

import { toStoreProduct } from "@/lib/store-product";
import { prisma } from "@/lib/prisma";
import type { StoreProduct } from "@/types";

export async function getCartProducts(
  ids: string[],
): Promise<StoreProduct[]> {
  if (ids.length === 0) return [];

  const products = await prisma.product.findMany({
    where: { id: { in: ids.slice(0, 100) }, status: "ACTIVE" },
  });

  return products.map(toStoreProduct);
}
