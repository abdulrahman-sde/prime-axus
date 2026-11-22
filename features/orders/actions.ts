"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { sendEmail } from "@/lib/email";
import {
  CARRIERS,
  TRACKING_NUMBER_RE,
  buildTrackingUrl,
  normalizeTrackingNumber,
  generateTrackingToken,
  orderRef,
  trackingLink,
} from "@/lib/tracking";
import { BUSINESS_NAME } from "@/constants/policies";
import { CONTACT_EMAIL } from "@/constants/contact";

const STATUSES = [
  "PENDING",
  "PAID",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

const inputSchema = z.object({
  id: z.string().min(1).max(64),
  status: z.enum(STATUSES),
  carrier: z.enum(CARRIERS).optional(),
  trackingNumber: z.string().trim().regex(TRACKING_NUMBER_RE).optional(),
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com";

export async function updateOrderStatus(
  id: string,
  status: string,
  tracking?: { carrier?: string; trackingNumber?: string },
) {
  await requireAdmin();
  const input = inputSchema.parse({
    id,
    status,
    carrier: tracking?.carrier || undefined,
    trackingNumber: tracking?.trackingNumber || undefined,
  });

  const existing = await prisma.order.findUnique({ where: { id: input.id } });
  if (!existing) throw new Error("Order not found");

  const data: Record<string, unknown> = { status: input.status };

  if (input.status === "SHIPPED") {
    // Tracking is required when first marking an order shipped.
    const carrier = input.carrier ?? existing.trackingCarrier;
    const rawNumber = input.trackingNumber ?? existing.trackingNumber;
    if (!carrier || !rawNumber) {
      throw new Error(
        "Carrier and tracking number are required to mark shipped",
      );
    }
    const number = normalizeTrackingNumber(rawNumber);
    data.trackingCarrier = carrier;
    data.trackingNumber = number;
    data.trackingUrl = buildTrackingUrl(carrier, number);
    if (!existing.shippedAt) data.shippedAt = new Date();
    data.deliveredAt = null;
  } else if (input.status === "DELIVERED") {
    data.deliveredAt = existing.deliveredAt ?? new Date();
    if (!existing.shippedAt) data.shippedAt = new Date();
  } else if (input.status === "PENDING" || input.status === "PAID") {
    data.shippedAt = null;
    data.deliveredAt = null;
  }

  const updated = await prisma.order.update({
    where: { id: input.id },
    data,
  });

  // Email the customer once, when the order first becomes shipped or the
  // tracking details change.
  const becameShipped =
    input.status === "SHIPPED" &&
    (existing.status !== "SHIPPED" ||
      existing.trackingNumber !== updated.trackingNumber);
  if (becameShipped && updated.trackingNumber) {
    const ref = orderRef(updated.id);
    // Older orders have no token yet; create one lazily.
    let token = updated.trackingToken;
    if (!token) {
      token = generateTrackingToken();
      await prisma.order.update({
        where: { id: updated.id },
        data: { trackingToken: token },
      });
    }
    const lines = [
      `Hi ${updated.customerName}, your order ${ref} has shipped!`,
      "",
      `Carrier: ${updated.trackingCarrier}`,
      `Tracking number: ${updated.trackingNumber}`,
      ...(updated.trackingUrl
        ? [`Track your package: ${updated.trackingUrl}`]
        : []),
      "",
      `Check your order status any time (private link): ${trackingLink(siteUrl, token)}`,
      "",
      `Questions? Reply to this email or write to ${CONTACT_EMAIL}.`,
      `- ${BUSINESS_NAME}`,
    ];
    await sendEmail(
      updated.customerEmail,
      `Your ${BUSINESS_NAME} order ${ref} has shipped`,
      lines.join("\n"),
    );
  }
}
