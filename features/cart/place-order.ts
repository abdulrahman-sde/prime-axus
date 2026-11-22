"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/require-admin";
import { phoneSchema, priceCart } from "@/lib/price-cart";
import { sendEmail } from "@/lib/email";
import { renderEmail } from "@/lib/email-template";
import { generateTrackingToken, orderRef, trackingLink } from "@/lib/tracking";
import { BUSINESS_NAME, CHECKOUT_ENABLED } from "@/constants/policies";
import { CONTACT_EMAIL } from "@/constants/contact";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.primeaxus.com";

const customerSchema = z.object({
  customerName: z.string().trim().min(2).max(120),
  customerPhone: phoneSchema,
  address: z.string().trim().min(8).max(400),
});

const keySchema = z
  .string()
  .min(16)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

const PENDING_PAYMENT_MARKER = "Pending - we contact you to arrange payment";

/**
 * Places an order for the signed-in customer without taking payment. We contact
 * them on WhatsApp or email to arrange it. Stock is reserved here and restored
 * if the order is cancelled (see updateOrderStatus).
 */
export async function placeOrder(input: {
  items: unknown;
  customer: unknown;
  checkoutKey: string;
}): Promise<{ orderId: string; ref: string }> {
  // With online payment live, orders must go through PayPal, never unpaid.
  if (CHECKOUT_ENABLED) throw new Error("Please pay online to place your order");
  const session = await requireUser();
  const customer = customerSchema.parse(input.customer);
  const checkoutKey = keySchema.parse(input.checkoutKey);

  // Double-click / retry safety: the same key always maps to the same order.
  const existing = await prisma.order.findUnique({ where: { checkoutKey } });
  if (existing) {
    if (existing.userId !== session.user.id) throw new Error("Order not found");
    return { orderId: existing.id, ref: orderRef(existing.id) };
  }

  // Unpaid orders reserve stock, so cap how many one account can hold open.
  const open = await prisma.order.count({
    where: { userId: session.user.id, status: "PENDING" },
  });
  if (open >= 5) {
    throw new Error(
      "You have several orders awaiting confirmation. Please wait for us to contact you.",
    );
  }

  const { lines, shipping, total } = await priceCart(input.items);

  const order = await prisma.$transaction(async (tx) => {
    // Reserve stock first; a conditional update prevents overselling.
    for (const l of lines) {
      if (l.product.stock === null) continue;
      const res = await tx.product.updateMany({
        where: { id: l.product.id, stock: { gte: l.item.qty } },
        data: { stock: { decrement: l.item.qty } },
      });
      if (res.count === 0) {
        throw new Error(`${l.product.name} does not have enough stock`);
      }
    }
    return tx.order.create({
      data: {
        ...customer,
        customerEmail: session.user.email,
        userId: session.user.id,
        checkoutKey,
        paymentMethod: PENDING_PAYMENT_MARKER,
        trackingToken: generateTrackingToken(),
        status: "PENDING",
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
  });

  const ref = orderRef(order.id);
  const itemLines = lines.map(
    (l) =>
      `- ${l.item.qty} x ${l.product.name}${l.item.size ? ` (${l.item.size})` : ""}: $${(l.price * l.item.qty).toFixed(2)}`,
  );
  const common = [
    `Order number: ${ref}`,
    ...itemLines,
    `Shipping: ${shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`}`,
    `Total: $${total.toFixed(2)}`,
    "",
    `Shipping to: ${customer.address}`,
    `Phone / WhatsApp: ${customer.customerPhone}`,
  ];

  const emailItems = lines.map((l) => ({
    name: l.product.name,
    meta: `Qty ${l.item.qty}${l.item.size ? ` · ${l.item.size}` : ""}`,
    amount: `$${(l.price * l.item.qty).toFixed(2)}`,
    image: l.product.image,
  }));
  const emailTotals = [
    {
      label: "Subtotal",
      value: `$${(total - shipping).toFixed(2)}`,
    },
    {
      label: "Shipping",
      value: shipping === 0 ? "Free" : `$${shipping.toFixed(2)}`,
    },
    { label: "Total", value: `$${total.toFixed(2)}`, strong: true },
  ];
  const statusUrl = order.trackingToken
    ? trackingLink(siteUrl, order.trackingToken)
    : `${siteUrl}/account/orders`;
  await sendEmail(
    session.user.email,
    `We received your ${BUSINESS_NAME} order ${ref}`,
    [
      `Thanks for your order, ${customer.customerName}!`,
      "",
      "We'll reach out on WhatsApp or email shortly to confirm your order and arrange payment. Nothing has been charged.",
      "",
      ...common,
      "",
      order.trackingToken
        ? `Check your order status any time: ${trackingLink(siteUrl, order.trackingToken)}`
        : `Check your order status in your account: ${siteUrl}/account/orders`,
      "",
      `Questions? Message us on WhatsApp or write to ${CONTACT_EMAIL}.`,
      `- ${BUSINESS_NAME}`,
    ].join("\n"),
    renderEmail(
      {
        preheader: `Order ${ref} received. Nothing has been charged.`,
        heading: "Thanks for your order",
        paragraphs: [
          `Hi ${customer.customerName}, we received your order. We'll reach out on WhatsApp or email shortly to confirm it and arrange payment. Nothing has been charged.`,
        ],
        details: [
          { label: "Order number", value: ref },
          { label: "Phone / WhatsApp", value: customer.customerPhone },
        ],
        items: emailItems,
        totals: emailTotals,
        button: { label: "View order status", url: statusUrl },
        footnote: `Shipping to: ${customer.address}. Questions? Message us on WhatsApp or write to ${CONTACT_EMAIL}.`,
      },
      siteUrl,
    ),
  );
  await sendEmail(
    CONTACT_EMAIL,
    `New order ${ref} awaiting payment ($${total.toFixed(2)})`,
    [
      `${customer.customerName} (${session.user.email}) placed an order.`,
      "",
      ...common,
      "",
      `Manage it in the dashboard: ${siteUrl}/dashboard/orders`,
    ].join("\n"),
    renderEmail(
      {
        preheader: `${customer.customerName} placed order ${ref}`,
        heading: "New order awaiting payment",
        paragraphs: [
          `${customer.customerName} (${session.user.email}) placed an order. Contact them to confirm it and send payment details.`,
        ],
        details: [
          { label: "Order number", value: ref },
          { label: "Phone / WhatsApp", value: customer.customerPhone },
          { label: "Ship to", value: customer.address },
        ],
        items: emailItems,
        totals: emailTotals,
        button: {
          label: "Open in dashboard",
          url: `${siteUrl}/dashboard/orders`,
        },
      },
      siteUrl,
    ),
  );

  return { orderId: order.id, ref };
}
