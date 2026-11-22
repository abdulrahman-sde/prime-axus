import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import { formatPrice } from "@/lib/utils";
import OrdersPage from "@/features/orders/orders-page";
import { orderRef } from "@/lib/tracking";
import {
  confirmationMessage,
  confirmationSubject,
  mailtoLink,
  whatsappLink,
} from "@/lib/order-messages";

export const dynamic = "force-dynamic";

const STATUS_LABEL = {
  PENDING: "Pending",
  PAID: "Paid",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
} as const;

export default async function OrdersRoute() {
  await requireAdmin();
  const orders = await prisma.order.findMany({
    orderBy: { createdAt: "desc" },
    include: { items: { include: { product: true } } },
  });

  const totalSales = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + o.total.toNumber(), 0);
  const pendingOrders = orders.filter((o) => o.status === "PENDING").length;
  const fulfillmentRate =
    orders.length === 0
      ? "0%"
      : `${Math.round(
          (orders.filter(
            (o) => o.status !== "PENDING" && o.status !== "CANCELLED",
          ).length /
            orders.length) *
            100,
        )}%`;

  return (
    <OrdersPage
      summary={{
        totalSales: formatPrice(totalSales),
        pendingOrders,
        fulfillmentRate,
      }}
      orders={orders.map((order) => {
        const ref = orderRef(order.id);
        const message = confirmationMessage({
          name: order.customerName,
          ref,
          items: order.items.map((i) => ({
            name: i.name,
            size: i.size,
            quantity: i.quantity,
            price: i.price.toNumber(),
          })),
          shipping: order.shipping.toNumber(),
          total: order.total.toNumber(),
        });
        return {
          id: order.id,
          phone: order.customerPhone,
          emailHref: mailtoLink(
            order.customerEmail,
            confirmationSubject(ref),
            message,
          ),
          whatsappHref: whatsappLink(order.customerPhone, message),
          displayId: `#${order.id.slice(-8).toUpperCase()}`,
          customer: {
            name: order.customerName,
            email: order.customerEmail,
          },
          items: order.items.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            price: item.price.toNumber(),
            size: item.size,
            image: item.product.image,
          })),
          date: order.createdAt.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          total: order.total.toNumber(),
          shipping: order.shipping.toNumber(),
          status: STATUS_LABEL[order.status],
          address: order.address,
          trackingCarrier: order.trackingCarrier,
          trackingNumber: order.trackingNumber,
          trackingUrl: order.trackingUrl,
        };
      })}
    />
  );
}
