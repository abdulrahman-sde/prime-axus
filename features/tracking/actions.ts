"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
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

export type TrackResult =
  { ok: true; order: TrackedOrder } | { ok: false; error: string };

const schema = z.object({
  ref: z
    .string()
    .trim()
    .transform((v) => v.replace(/^#/, "").toLowerCase())
    .pipe(z.string().regex(/^[a-z0-9]{8}$/)),
  email: z.string().trim().toLowerCase().email().max(200),
});

const NOT_FOUND =
  "We couldn't find an order matching those details. Check the order number and the email used at checkout.";

// Best-effort in-memory throttle (per server instance) against guessing.
const attempts = new Map<string, { count: number; reset: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function throttled(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.reset < now) {
    attempts.set(key, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_ATTEMPTS;
}

const fmt = (d: Date | null) =>
  d
    ? d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

export async function trackOrder(raw: {
  ref: string;
  email: string;
}): Promise<TrackResult> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: NOT_FOUND };
  const { ref, email } = parsed.data;

  if (throttled(email)) {
    return {
      ok: false,
      error: "Too many attempts. Please try again in a few minutes.",
    };
  }

  const order = await prisma.order.findFirst({
    where: {
      id: { endsWith: ref },
      customerEmail: { equals: email, mode: "insensitive" },
    },
    include: { items: true },
  });
  if (!order || orderRef(order.id).toLowerCase() !== ref) {
    return { ok: false, error: NOT_FOUND };
  }

  return {
    ok: true,
    order: {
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
    },
  };
}
