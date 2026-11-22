"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/require-admin";
import { sendEmail } from "@/lib/email";
import { renderEmail } from "@/lib/email-template";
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

  const wasCancelled = existing.status === "CANCELLED";
  const willCancel = input.status === "CANCELLED";

  // Stock is reserved when an order is placed, so cancelling gives it back and
  // un-cancelling takes it again (and fails if there is not enough left).
  const updated = await prisma.$transaction(async (tx) => {
    if (wasCancelled !== willCancel) {
      const items = await tx.orderItem.findMany({
        where: { orderId: input.id },
      });
      for (const item of items) {
        if (willCancel) {
          await tx.product.updateMany({
            where: { id: item.productId, stock: { not: null } },
            data: { stock: { increment: item.quantity } },
          });
        } else {
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });
          if (!product) throw new Error(`Product missing for ${item.name}`);
          if (product.stock !== null) {
            const res = await tx.product.updateMany({
              where: { id: item.productId, stock: { gte: item.quantity } },
              data: { stock: { decrement: item.quantity } },
            });
            if (res.count === 0) {
              throw new Error(`Not enough stock to reopen: ${item.name}`);
            }
          }
        }
      }
    }
    return tx.order.update({ where: { id: input.id }, data });
  });

  // Tell the customer about the change (best effort). PENDING is internal.
  const statusChanged = existing.status !== updated.status;
  const trackingChanged =
    updated.status === "SHIPPED" &&
    existing.trackingNumber !== updated.trackingNumber;
  if ((statusChanged || trackingChanged) && updated.status !== "PENDING") {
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
    const link = `Check your order status any time (private link): ${trackingLink(siteUrl, token)}`;
    const hello = `Hi ${updated.customerName},`;
    let subject: string;
    let body: string[];
    switch (updated.status) {
      case "PAID":
        subject = `Your ${BUSINESS_NAME} order ${ref} is confirmed`;
        body = [
          `${hello} your order ${ref} is confirmed and payment is received. We're packing it now and will email you the tracking number when it ships.`,
        ];
        break;
      case "SHIPPED":
        subject = `Your ${BUSINESS_NAME} order ${ref} has shipped`;
        body = [
          `${hello} your order ${ref} has shipped!`,
          "",
          `Carrier: ${updated.trackingCarrier}`,
          `Tracking number: ${updated.trackingNumber}`,
          ...(updated.trackingUrl
            ? [`Track your package: ${updated.trackingUrl}`]
            : []),
        ];
        break;
      case "DELIVERED":
        subject = `Your ${BUSINESS_NAME} order ${ref} was delivered`;
        body = [
          `${hello} your order ${ref} is marked as delivered. If anything is wrong, tell us within the return window and we'll help.`,
        ];
        break;
      default:
        subject = `Your ${BUSINESS_NAME} order ${ref} was cancelled`;
        body = [
          `${hello} your order ${ref} has been cancelled. If you already paid, we'll refund it to the original payment method. Questions? We're happy to help.`,
        ];
    }
    const statusUrl = trackingLink(siteUrl, token);
    const heading =
      updated.status === "PAID"
        ? "Your order is confirmed"
        : updated.status === "SHIPPED"
          ? "Your order has shipped"
          : updated.status === "DELIVERED"
            ? "Your order was delivered"
            : "Your order was cancelled";
    const paragraph =
      updated.status === "PAID"
        ? `${hello} your order is confirmed and payment is received. We're packing it now and will email you the tracking number when it ships.`
        : updated.status === "SHIPPED"
          ? `${hello} good news, your order is on its way.`
          : updated.status === "DELIVERED"
            ? `${hello} your order is marked as delivered. If anything is wrong, tell us within the return window and we'll help.`
            : `${hello} your order has been cancelled. If you already paid, we'll refund it to the original payment method.`;
    const shippedDetails =
      updated.status === "SHIPPED"
        ? [
            { label: "Carrier", value: updated.trackingCarrier ?? "" },
            { label: "Tracking number", value: updated.trackingNumber ?? "" },
          ]
        : [];
    await sendEmail(
      updated.customerEmail,
      subject,
      [
        ...body,
        "",
        link,
        "",
        `Questions? Message us on WhatsApp or write to ${CONTACT_EMAIL}.`,
        `- ${BUSINESS_NAME}`,
      ].join("\n"),
      renderEmail(
        {
          preheader: subject,
          heading,
          paragraphs: [paragraph],
          details: [{ label: "Order number", value: ref }, ...shippedDetails],
          button:
            updated.status === "SHIPPED" && updated.trackingUrl
              ? { label: "Track your package", url: updated.trackingUrl }
              : { label: "View order status", url: statusUrl },
          footnote:
            updated.status === "SHIPPED" && updated.trackingUrl
              ? `You can also check your order any time: ${statusUrl}`
              : `Questions? Message us on WhatsApp or write to ${CONTACT_EMAIL}.`,
        },
        siteUrl,
      ),
    );
  }
}
