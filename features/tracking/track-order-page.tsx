"use client";

import { useState, useTransition } from "react";
import { trackOrder, type TrackedOrder } from "@/features/tracking/actions";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "PAID", label: "Order placed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

function reached(order: TrackedOrder, key: (typeof STEPS)[number]["key"]) {
  if (order.status === "CANCELLED") return false;
  if (key === "PAID") return true;
  if (key === "SHIPPED")
    return order.status === "SHIPPED" || order.status === "DELIVERED";
  return order.status === "DELIVERED";
}

function stepDate(order: TrackedOrder, key: (typeof STEPS)[number]["key"]) {
  if (key === "PAID") return order.placedAt;
  if (key === "SHIPPED") return order.shippedAt;
  return order.deliveredAt;
}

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

      {order && (
        <section className="mt-8 rounded-2xl border border-border p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-medium text-foreground">
              Order {order.ref}
            </h2>
            <span className="text-sm text-muted-foreground">
              Placed {order.placedAt}
            </span>
          </div>

          {order.status === "CANCELLED" ? (
            <p className="mt-4 text-sm text-muted-foreground">
              This order was cancelled. Contact us if you have questions.
            </p>
          ) : order.status === "PENDING" ? (
            <p className="mt-4 text-sm text-muted-foreground">
              We&apos;re waiting for payment confirmation on this order.
            </p>
          ) : (
            <ol className="mt-6 grid gap-4 sm:grid-cols-3">
              {STEPS.map((step) => {
                const done = reached(order, step.key);
                const date = stepDate(order, step.key);
                return (
                  <li key={step.key} className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-medium",
                        done
                          ? "bg-foreground text-background"
                          : "border border-border text-muted-foreground",
                      )}
                    >
                      {done ? "✓" : ""}
                    </span>
                    <div>
                      <p
                        className={cn(
                          "text-sm font-medium",
                          done ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {step.label}
                      </p>
                      {done && date && (
                        <p className="text-xs text-muted-foreground">{date}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {order.trackingNumber && (
            <div className="mt-6 rounded-xl bg-muted/50 p-4 text-sm">
              <p className="text-foreground">
                <span className="text-muted-foreground">Carrier:</span>{" "}
                {order.carrier}
              </p>
              <p className="mt-1 text-foreground">
                <span className="text-muted-foreground">Tracking number:</span>{" "}
                {order.trackingNumber}
              </p>
              {order.trackingUrl && (
                <a
                  href={order.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-block font-medium text-foreground underline underline-offset-4"
                >
                  Track package
                </a>
              )}
            </div>
          )}

          <ul className="mt-6 divide-y divide-border border-t border-border text-sm">
            {order.items.map((item, i) => (
              <li key={i} className="flex justify-between gap-4 py-2.5">
                <span className="text-foreground">
                  {item.name}
                  {item.size ? ` (${item.size})` : ""}
                </span>
                <span className="text-muted-foreground">× {item.quantity}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
