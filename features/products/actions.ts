"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { createProductSchema, type CreateProductInput } from "@/lib/validations/product";

export type CreateProductState = {
  error?: string;
};

export async function createProduct(
  _prevState: CreateProductState,
  input: CreateProductInput,
): Promise<CreateProductState> {
  await requireAdmin();
  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { name, description, type, category, sizes, price, stock, status, imageUrl, imageUrls, featured, discountPercent } =
    parsed.data;

  await prisma.product.create({
    data: {
      name,
      description: description || null,
      type: type || null,
      category: category ?? null,
      sizes,
      price: price.toFixed(2),
      stock: stock ?? null,
      status: status === "active" ? "ACTIVE" : "DRAFT",
      featured,
      image: imageUrl || null,
      images: imageUrls,
      discountPercent,
    },
  });

  redirect("/dashboard/inventory");
}

export async function updateProduct(
  id: string,
  _prevState: CreateProductState,
  input: CreateProductInput,
): Promise<CreateProductState> {
  await requireAdmin();
  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const { name, description, type, category, sizes, price, stock, status, imageUrl, imageUrls, featured, discountPercent } =
    parsed.data;

  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) return { error: "Product not found" };

  await prisma.product.update({
    where: { id },
    data: {
      name,
      description: description || null,
      type: type || null,
      category: category ?? null,
      sizes,
      price: price.toFixed(2),
      stock: stock ?? null,
      status: status === "active" ? "ACTIVE" : "DRAFT",
      featured,
      image: imageUrl || null,
      images: imageUrls,
      discountPercent,
    },
  });

  redirect("/dashboard/inventory");
}

/**
 * Deletes a product. Products that appear in past orders can't be removed
 * without breaking order history, so those are archived (hidden) instead.
 */
export async function deleteProduct(
  id: string,
): Promise<{ result: "deleted" | "archived" }> {
  await requireAdmin();
  const ordered = await prisma.orderItem.count({ where: { productId: id } });
  if (ordered > 0) {
    await prisma.product.update({
      where: { id },
      data: { status: "ARCHIVED", featured: false },
    });
    return { result: "archived" };
  }
  await prisma.product.delete({ where: { id } });
  return { result: "deleted" };
}

export async function updateProductStatus(id: string, status: string) {
  await requireAdmin();
  if (!["ACTIVE", "DRAFT", "ARCHIVED"].includes(status)) return;
  await prisma.product.update({
    where: { id },
    data: { status: status as "ACTIVE" | "DRAFT" | "ARCHIVED" },
  });
}

export async function updateProductStock(id: string, stock: number | null) {
  await requireAdmin();
  if (stock !== null && (!Number.isInteger(stock) || stock < 0)) return;
  await prisma.product.update({ where: { id }, data: { stock } });
}

export async function updateProductPrice(id: string, price: number) {
  await requireAdmin();
  if (!Number.isFinite(price) || price <= 0) return;
  await prisma.product.update({ where: { id }, data: { price: price.toFixed(2) } });
}
