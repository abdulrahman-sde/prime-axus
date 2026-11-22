"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/require-admin";
import { phoneSchema, priceCart } from "@/lib/price-cart";
import { sendEmail } from "@/lib/email";
import { renderEmail } from "@/lib/email-template";
import { generateTrackingToken, trackingLink } from "@/lib/tracking";
import {
  capturePaypalOrderById,
  createPaypalOrder,
  getPaypalOrder,
} from "@/lib/paypal";
import { BUSINESS_NAME, CHECKOUT_ENABLED } from "@/constants/policies";
import { CONTACT_EMAIL } from "@/constants/contact";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com";

const customerSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: phoneSchema,
  address: z.string().trim().min(8).max(400),
});

export async function createPaypalCheckout(rawItems: unknown): Promise<string> {
  if (!CHECKOUT_ENABLED) throw new Error("Checkout is not available yet");
  await requireUser();
  const { lines, total } = await priceCart(rawItems);
  const description = `${BUSINESS_NAME} order: ${lines
    .map((l) => `${l.item.qty}x ${l.product.name}`)
    .join(", ")}`;
  return createPaypalOrder(total.toFixed(2), description);
}

export async function capturePaypalCheckout(input: {
  paypalOrderId: string;
  customer: unknown;
  items: unknown;
}): Promise<{ orderId: string }> {
  if (!CHECKOUT_ENABLED) throw new Error("Checkout is not available yet");
  const session = await requireUser();
  const paypalOrderId = z.string().min(5).max(64).parse(input.paypalOrderId);
  const customer = customerSchema.parse(input.customer);
  const marker = `PayPal ${paypalOrderId}`;

  // Idempotency: a retry must not create a second order.
  const existing = await prisma.order.findFirst({
    where: { paymentMethod: marker, userId: session.user.id },
  });
  if (existing) return { orderId: existing.id };

  const { lines, shipping, total } = await priceCart(input.items);

  // The PayPal order must be for exactly what the server just priced.
  const pre = await getPaypalOrder(paypalOrderId);
  if (pre.purchase_units[0]?.amount.value !== total.toFixed(2)) {
    throw new Error(
      "Cart total changed. Please review your cart and try again.",
    );
  }

  const captured = await capturePaypalOrderById(paypalOrderId);
  const capture = captured.purchase_units[0]?.payments?.captures?.[0];
  if (captured.status !== "COMPLETED" || capture?.status !== "COMPLETED") {
    throw new Error("Your payment was not completed");
  }

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        ...customer,
        customerEmail: session.user.email,
        userId: session.user.id,
        paymentMethod: marker,
        trackingToken: generateTrackingToken(),
        status: "PAID",
        shipping: shipping.toFixed(2),
        total: total.toFixed(2),
        items: {
          create: lines.map((l) => ({
            productId: l.product.id,
            name: l.product.name,
            size: l.item.size,
            price: l.price.toFixed(2),
            quantity: l.item.qty,
          })),
        },
      },
    });
    for (const l of lines) {
      if (l.product.stock !== null) {
        // Conditional, so stock can never go negative. The customer has
        // already paid, so the order is kept even if stock ran out meanwhile.
        await tx.product.updateMany({
          where: { id: l.product.id, stock: { gte: l.item.qty } },
          data: { stock: { decrement: l.item.qty } },
        });
      }
    }
    return created;
  });

  const ref = order.id.slice(-8).toUpperCase();
  const body = [
    `Thanks for your order, ${customer.customerName}!`,
    "",
    `Order number: ${ref}`,
    order.trackingToken
      ? `Track your order any time (private link): ${trackingLink(siteUrl, order.trackingToken)}`
      : `Track your order any time at ${siteUrl}/track-order (use this order number and your email).`,
    ...lines.map(
      (l) =>
        `- ${l.item.qty} x ${l.product.name}: $${(l.price * l.item.qty).toFixed(2)}`,
    ),
    `Shipping: ${shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}`,
    `Total paid: $${total.toFixed(2)}`,
    "",
    `Shipping to: ${customer.address}`,
    `Phone: ${customer.customerPhone}`,
    `Account: ${session.user.email}`,
    "",
    `Questions? Message us on WhatsApp or write to ${CONTACT_EMAIL}.`,
    `- ${BUSINESS_NAME}`,
  ].join("\n");
  const paidItems = lines.map((l) => ({
    name: l.product.name,
    meta: `Qty ${l.item.qty}`,
    amount: `$${(l.price * l.item.qty).toFixed(2)}`,
    image: l.product.image,
  }));
  const paidTotals = [
    {
      label: "Shipping",
      value: shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`,
    },
    { label: "Total paid", value: `$${total.toFixed(2)}`, strong: true },
  ];
  const paidStatusUrl = order.trackingToken
    ? trackingLink(siteUrl, order.trackingToken)
    : `${siteUrl}/track-order`;
  await sendEmail(
    session.user.email,
    `Your ${BUSINESS_NAME} order ${ref}`,
    body,
    renderEmail(
      {
        preheader: `Order ${ref} is confirmed.`,
        heading: "Thanks for your order",
        paragraphs: [
          `Hi ${customer.customerName}, your payment was received and your order is confirmed. We'll email you a tracking number when it ships.`,
        ],
        details: [{ label: "Order number", value: ref }],
        items: paidItems,
        totals: paidTotals,
        button: { label: "Track your order", url: paidStatusUrl },
        footnote: `Shipping to: ${customer.address}. Questions? Message us on WhatsApp or write to ${CONTACT_EMAIL}.`,
      },
      siteUrl,
    ),
  );
  await sendEmail(
    CONTACT_EMAIL,
    `New paid order ${ref} ($${total.toFixed(2)})`,
    body,
    renderEmail(
      {
        preheader: `Paid order ${ref}`,
        heading: "New paid order",
        paragraphs: [
          `${customer.customerName} (${session.user.email}) paid for an order.`,
        ],
        details: [
          { label: "Order number", value: ref },
          { label: "Phone", value: customer.customerPhone },
          { label: "Ship to", value: customer.address },
        ],
        items: paidItems,
        totals: paidTotals,
        button: {
          label: "Open in dashboard",
          url: `${siteUrl}/dashboard/orders`,
        },
      },
      siteUrl,
    ),
  );

  return { orderId: order.id };
}
