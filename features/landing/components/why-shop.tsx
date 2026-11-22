import {
  Box,
  Headset,
  RotateLeft,
  ShieldCheck,
  Truck,
  Location,
} from "reicon-react";
import {
  BUSINESS_LOCATION,
  RETURN_WINDOW_DAYS,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FLAT_RATE,
  SHIPPING_PROCESSING,
  SHIPPING_REGION,
  SHIPPING_TRANSIT,
} from "@/constants/policies";

const BENEFITS = [
  {
    icon: Box,
    title: "A small, well-chosen catalog",
    description:
      "We list practical products for the kitchen, desk and pet corner instead of burying you in thousands of near-identical options.",
  },
  {
    icon: Truck,
    title: `Free shipping over $${FREE_SHIPPING_THRESHOLD}`,
    description: `Standard shipping is free on orders over $${FREE_SHIPPING_THRESHOLD}, otherwise $${SHIPPING_FLAT_RATE}, within the ${SHIPPING_REGION}. Orders ship in ${SHIPPING_PROCESSING} and usually arrive in ${SHIPPING_TRANSIT}.`,
  },
  {
    icon: RotateLeft,
    title: `${RETURN_WINDOW_DAYS}-day returns`,
    description:
      "Changed your mind or something isn't right? Our return policy is written in plain language, with no hidden steps.",
  },
  {
    icon: ShieldCheck,
    title: "Clear prices, no surprises",
    description:
      "The price on the product page is the price you pay. Shipping is shown up front, before you order.",
  },
  {
    icon: Headset,
    title: "Real people on support",
    description:
      "Email or message us on WhatsApp and a person replies within 1 business day.",
  },
  {
    icon: Location,
    title: "A registered US business",
    description: `Prime Axus is operated by a Texas LLC based in ${BUSINESS_LOCATION}, with our details published in the footer.`,
  },
];

export default function WhyShop() {
  return (
    <section className="border-y border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mb-8 max-w-xl">
          <h2 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-medium tracking-tight text-foreground">
            Why shop with Prime Axus
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Simple promises we can keep, written down in our policies.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-background p-5"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-muted">
                <Icon size={18} className="text-foreground" />
              </span>
              <h3 className="mt-4 text-base font-medium text-foreground">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                {description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
