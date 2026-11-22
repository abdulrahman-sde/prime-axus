import { toStoreProduct } from "@/lib/store-product";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getTopCategories } from "@/lib/categories";
import LandingPage from "@/features/landing/landing-page";

export const metadata: Metadata = {
  title: "Prime Axus | Curated Home, Office & Pet Essentials",
  description:
    "Shop premium home essentials, kitchen gear, office supplies, and pet care favorites at Prime Axus — curated quality, fair pricing, and reliable delivery.",
  alternates: {
    canonical: "/",
  },
};

// export const revalidate = 300;

export default async function Home() {
  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
  });

  const featuredProducts = products.filter((p) => p.featured);
  const featured =
    featuredProducts.length > 0
      ? featuredProducts.slice(0, 5)
      : products.slice(0, 5);

  const categories = await getTopCategories(3);

  return (
    <LandingPage
      products={featured.map(toStoreProduct)}
      categories={categories}
    />
  );
}
