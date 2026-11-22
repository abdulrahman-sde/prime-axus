import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { orderRef } from "@/lib/tracking";
import { formatPrice } from "@/lib/utils";
import SignOutButton from "@/features/auth/components/sign-out-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My orders",
  robots: { index: false, follow: false },
};

const STATUS_LABEL = {
  PENDING: "Awaiting confirmation",
  PAID: "Confirmed",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
} as const;

export default async function MyOrdersPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/account/login?next=/account/orders");

  // Only this customer's orders: the filter is the session user id.
  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: { items: true },
  });

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] font-medium tracking-tight text-foreground">
            My orders
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Signed in as {session.user.email}
          </p>
        </div>
        <SignOutButton />
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">
            You haven&apos;t placed an order yet.
          </p>
          <Link
            href="/products"
            className="mt-3 inline-block text-sm font-medium text-foreground underline underline-offset-4"
          >
            Browse products
          </Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/account/orders/${order.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-5 transition-colors hover:bg-muted/40"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Order {orderRef(order.id)}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {order.createdAt.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}{" "}
                    · {order.items.reduce((n, i) => n + i.quantity, 0)} item
                    {order.items.reduce((n, i) => n + i.quantity, 0) === 1
                      ? ""
                      : "s"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground">
                    {formatPrice(order.total.toNumber())}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {STATUS_LABEL[order.status]}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
