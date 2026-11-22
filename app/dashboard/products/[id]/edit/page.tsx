import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import AddProductPage from "@/features/products/add-product-page";

export const dynamic = "force-dynamic";

export default async function EditProductRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const p = await prisma.product.findUnique({ where: { id } });
  if (!p) notFound();

  return (
    <AddProductPage
      product={{
        id: p.id,
        name: p.name,
        description: p.description ?? "",
        type: p.type ?? "",
        category: (p.category as never) ?? undefined,
        sizes: p.sizes as ("S" | "M" | "L")[],
        price: p.price.toNumber(),
        stock: p.stock,
        status: p.status === "ACTIVE" ? "active" : "draft",
        featured: p.featured,
        discountPercent: p.discountPercent,
        image: p.image,
        images: p.images,
      }}
    />
  );
}
