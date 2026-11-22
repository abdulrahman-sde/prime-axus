import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import DashboardHomePage from "@/features/dashboard/dashboard-home-page";

export const dynamic = "force-dynamic";

const STATUS_LABEL = {
  PENDING: "Pending",
  PAID: "Paid",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
} as const;

export default async function DashboardHomeRoute() {
  await requireAdmin();
  // Totals are computed in the database; only the 5 newest orders are loaded.
  const [recent, orderCount, sales, pendingOrders, fulfilled, recentProducts, activeProducts] =
    await Promise.all([
      prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { items: { include: { product: true } } },
      }),
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: { not: "CANCELLED" } },
      }),
      prisma.order.count({ where: { status: "PENDING" } }),
      prisma.order.count({ where: { status: { notIn: ["PENDING", "CANCELLED"] } } }),
      prisma.product.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
      prisma.product.count({ where: { status: "ACTIVE" } }),
    ]);

  const totalSales = sales._sum.total?.toNumber() ?? 0;
  const fulfillmentRate =
    orderCount === 0 ? "0%" : `${Math.round((fulfilled / orderCount) * 100)}%`;

  return (
    <DashboardHomePage
      summary={{
        totalSales: formatPrice(totalSales),
        pendingOrders,
        activeProducts,
        fulfillmentRate,
      }}
      recentProducts={recentProducts.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price.toNumber(),
        stock: p.stock,
        image: p.image,
        featured: p.featured,
      }))}
      recentOrders={recent.map((order) => ({
        id: order.id,
        displayId: `#${order.id.slice(-8).toUpperCase()}`,
        customer: order.customerName,
        itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
        total: order.total.toNumber(),
        status: STATUS_LABEL[order.status],
        date: order.createdAt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        image: order.items[0]?.product.image ?? null,
      }))}
    />
  );
}
