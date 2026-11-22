import type { Prisma } from "@/lib/generated/prisma/client";
import { orderRef } from "@/lib/tracking";

export interface TrackedOrder {
  ref: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  placedAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  items: { name: string; size: string | null; quantity: number }[];
}

export type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

const fmt = (d: Date | null) =>
  d
    ? d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

/** Customer-safe view: no address, email, prices or other orders. */
export function toTrackedOrder(order: OrderWithItems): TrackedOrder {
  return {
    ref: orderRef(order.id),
    status: order.status,
    placedAt: fmt(order.createdAt)!,
    shippedAt: fmt(order.shippedAt),
    deliveredAt: fmt(order.deliveredAt),
    carrier: order.trackingCarrier,
    trackingNumber: order.trackingNumber,
    trackingUrl: order.trackingUrl,
    items: order.items.map((i) => ({
      name: i.name,
      size: i.size,
      quantity: i.quantity,
    })),
  };
}
