import { requireAdmin } from "@/lib/require-admin";
import AddProductPage from "@/features/products/add-product-page";

export default async function AddProductRoute() {
  await requireAdmin();
  return <AddProductPage />;
}
