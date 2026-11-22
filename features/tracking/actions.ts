"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";
import { orderRef } from "@/lib/tracking";
import { toTrackedOrder, type TrackedOrder } from "@/lib/tracked-order";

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

// Durable throttle (shared across server instances and restarts): every
// lookup is recorded, and each key is limited per window.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;

async function clientIp() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || h.get("x-real-ip") || "unknown").slice(0, 64);
}

async function throttled(keys: string[]) {
  const since = new Date(Date.now() - WINDOW_MS);
  const counts = await Promise.all(
    keys.map((key) =>
      prisma.trackingAttempt.count({
        where: { key, createdAt: { gt: since } },
      }),
    ),
  );
  const blocked = counts.some((c) => c >= MAX_ATTEMPTS);
  if (!blocked) {
    await prisma.trackingAttempt.createMany({
      data: keys.map((key) => ({ key })),
    });
    // Opportunistic cleanup keeps the table small.
    if (Math.random() < 0.05) {
      await prisma.trackingAttempt.deleteMany({
        where: {
          createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      });
    }
  }
  return blocked;
}

export async function trackOrder(raw: {
  ref: string;
  email: string;
}): Promise<TrackResult> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: NOT_FOUND };
  const { ref, email } = parsed.data;

  if (await throttled([`email:${email}`, `ip:${await clientIp()}`])) {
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

  return { ok: true, order: toTrackedOrder(order) };
}
