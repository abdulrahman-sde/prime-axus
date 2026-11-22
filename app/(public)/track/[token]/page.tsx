import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import OrderStatus from "@/features/tracking/order-status";
import { prisma } from "@/lib/prisma";
import { toTrackedOrder } from "@/lib/tracked-order";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

const TOKEN_RE = /^[A-Za-z0-9_-]{32,64}$/;

export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!TOKEN_RE.test(token)) notFound();

  const order = await prisma.order.findUnique({
    where: { trackingToken: token },
    include: { items: true },
  });
  if (!order) notFound();

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] font-medium tracking-tight text-foreground">
        Your order
      </h1>
      <p className="mt-4 text-base leading-7 text-foreground/90">
        This private link is only for you. Don&apos;t share it. Lost it? Use{" "}
        <Link href="/track-order" className="underline underline-offset-4">
          order lookup
        </Link>
        .
      </p>
      <OrderStatus order={toTrackedOrder(order)} />
    </main>
  );
}
