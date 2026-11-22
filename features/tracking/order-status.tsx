import type { TrackedOrder } from "@/lib/tracked-order";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "PLACED", label: "Order placed" },
  { key: "PAID", label: "Confirmed" },
  { key: "SHIPPED", label: "Shipped" },
  { key: "DELIVERED", label: "Delivered" },
] as const;

function reached(order: TrackedOrder, key: (typeof STEPS)[number]["key"]) {
  if (order.status === "CANCELLED") return false;
  if (key === "PLACED") return true;
  if (key === "PAID") return order.status !== "PENDING";
  if (key === "SHIPPED")
    return order.status === "SHIPPED" || order.status === "DELIVERED";
  return order.status === "DELIVERED";
}

function stepDate(order: TrackedOrder, key: (typeof STEPS)[number]["key"]) {
  if (key === "PLACED") return order.placedAt;
  if (key === "PAID") return null;
  if (key === "SHIPPED") return order.shippedAt;
  return order.deliveredAt;
}

export default function OrderStatus({ order }: { order: TrackedOrder }) {
  return (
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
      ) : (
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

      {order.status === "PENDING" && (
        <p className="mt-4 text-sm text-muted-foreground">
          We&apos;re confirming this order. We&apos;ll contact you on WhatsApp
          or email to arrange payment, then ship it.
        </p>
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
  );
}
