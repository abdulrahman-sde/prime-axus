"use client";

import { useState, useTransition } from "react";
import { trackOrder } from "@/features/tracking/actions";
import OrderStatus from "@/features/tracking/order-status";
import type { TrackedOrder } from "@/lib/tracked-order";
import { Input } from "@/components/ui/input";

export default function TrackOrderPage() {
  const [ref, setRef] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setOrder(null);
    startTransition(async () => {
      try {
        const res = await trackOrder({ ref, email });
        if (res.ok) setOrder(res.order);
        else setError(res.error);
      } catch {
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="text-[clamp(1.75rem,1.4rem+1.2vw,2.5rem)] font-medium tracking-tight text-foreground">
        Track your order
      </h1>
      <p className="mt-4 text-base leading-7 text-foreground/90">
        Enter the order number from your confirmation email and the email
        address you used at checkout.
      </p>

      <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Order number
          <Input
            required
            value={ref}
            onChange={(e) => setRef(e.target.value)}
            placeholder="e.g. A1B2C3D4"
            maxLength={12}
            autoComplete="off"
            className="h-10"
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-foreground">
          Email
          <Input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            maxLength={200}
            autoComplete="email"
            className="h-10"
          />
        </label>
        <div className="sm:col-span-2">
          <button
            type="submit"
            disabled={pending}
            className="h-10 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Looking up…" : "Track order"}
          </button>
        </div>
      </form>

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-border p-4 text-sm text-muted-foreground"
        >
          {error}
        </p>
      )}

      {order && <OrderStatus order={order} />}
    </main>
  );
}
