import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toTrackedOrder } from "@/lib/tracked-order";
import { formatPrice } from "@/lib/utils";
import OrderStatus from "@/features/tracking/order-status";
import { CONTACT_WHATSAPP_HREF } from "@/constants/contact";
import { orderRef } from "@/lib/tracking";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order details",
  robots: { index: false, follow: false },
};

export default async function MyOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect(`/account/login?next=/account/orders/${encodeURIComponent(id)}`);

  // Scoped to the signed-in user: someone else's order id is just "not found".
  const order = await prisma.order.findFirst({
    where: { id, userId: session.user.id },
    include: { items: true },
  });
  if (!order) notFound();

  const wa = `${CONTACT_WHATSAPP_HREF}?text=${encodeURIComponent(
    `Hi Prime Axus, a question about order ${orderRef(order.id)}.`,
  )}`;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href="/account/orders"
        className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
      >
        All orders
      </Link>
      <h1 className="mt-3 text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] font-medium tracking-tight text-foreground">
        Order details
      </h1>

      <OrderStatus order={toTrackedOrder(order)} />

      <section className="mt-6 rounded-2xl border border-border p-5 text-sm sm:p-6">
        <div className="flex justify-between py-1 text-muted-foreground">
          <span>Shipping</span>
          <span className="text-foreground">
            {order.shipping.toNumber() === 0
              ? "Free"
              : formatPrice(order.shipping.toNumber())}
          </span>
        </div>
        <div className="flex justify-between py-1 font-medium text-foreground">
          <span>Total</span>
          <span>{formatPrice(order.total.toNumber())}</span>
        </div>
        <p className="mt-4 text-muted-foreground">
          Shipping to: <span className="text-foreground">{order.address}</span>
        </p>
        <p className="mt-4 text-muted-foreground">
          Questions about this order?{" "}
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Message us on WhatsApp
          </a>
          .
        </p>
      </section>
    </div>
  );
}
