import Link from "next/link";
import {
  CHECKOUT_ENABLED,
  REFUND_TIME,
  RETURN_WINDOW_DAYS,
  SHIPPING_FLAT_RATE,
  SHIPPING_PROCESSING,
  SHIPPING_REGION,
  SHIPPING_TRANSIT,
} from "@/constants/policies";
import { CONTACT_EMAIL, CONTACT_HOURS } from "@/constants/contact";

const FAQS = [
  {
    q: "How much is shipping and how long does it take?",
    a: `${SHIPPING_FLAT_RATE === 0 ? "Standard shipping is free" : `Standard shipping is $${SHIPPING_FLAT_RATE}`} on every order to addresses in the ${SHIPPING_REGION}. Orders ship in ${SHIPPING_PROCESSING} and usually arrive in ${SHIPPING_TRANSIT}.`,
  },
  {
    q: "What is your return policy?",
    a: `You can return items within ${RETURN_WINDOW_DAYS} days of delivery. Approved refunds are issued within ${REFUND_TIME}. Full details are in our Return & Refund Policy.`,
  },
  {
    q: "How do I pay?",
    a: CHECKOUT_ENABLED
      ? "You pay online at checkout through our payment provider. We never see or store your card details."
      : "Add items to your cart and send your order to us on WhatsApp. We confirm stock and your total, then send an invoice with payment instructions, such as a bank transfer. Nothing ships until payment is received, and you get a tracking number once it does. Online checkout is coming soon.",
  },
  {
    q: "Where do you ship?",
    a: `We currently ship within the ${SHIPPING_REGION} only.`,
  },
  {
    q: "How can I contact you?",
    a: `Email ${CONTACT_EMAIL} or message us on WhatsApp, ${CONTACT_HOURS}. We reply within 1 business day.`,
  },
];

export default function Faq() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-medium tracking-tight text-foreground">
            Frequently asked questions
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            More in our{" "}
            <Link
              href="/shipping-policy"
              className="underline underline-offset-4"
            >
              shipping
            </Link>{" "}
            and{" "}
            <Link
              href="/return-policy"
              className="underline underline-offset-4"
            >
              return
            </Link>{" "}
            policies.
          </p>
        </div>
        <div className="divide-y divide-border rounded-2xl border border-border">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                {q}
                <span
                  aria-hidden="true"
                  className="text-lg leading-none text-muted-foreground transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                {a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
