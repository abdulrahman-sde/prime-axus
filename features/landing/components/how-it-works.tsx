import { CHECKOUT_ENABLED, SHIPPING_PROCESSING } from "@/constants/policies";

const STEPS = CHECKOUT_ENABLED
  ? [
      { title: "Pick your products", description: "Browse the catalog and add what you need to your cart." },
      { title: "Check out online", description: "Sign in, enter your delivery details and pay securely through our payment provider." },
      { title: "We pack and ship", description: `Your order ships within ${SHIPPING_PROCESSING}.` },
      { title: "Track your delivery", description: "We email your carrier and tracking number when it ships, and you can follow every order under My Orders." },
    ]
  : [
      { title: "Create an account", description: "Sign up in a minute, add products to your cart and place your order. Nothing is charged yet." },
      { title: "We contact you", description: "We reach out on WhatsApp or email to confirm your order, then send an invoice with payment details." },
      { title: "We ship it", description: `Once paid, your order ships within ${SHIPPING_PROCESSING}.` },
      { title: "Track it in My Orders", description: "Follow your order status and carrier tracking number in your account." },
    ];

export default function HowItWorks() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="mb-8 max-w-xl">
        <h2 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)] font-medium tracking-tight text-foreground">
          How ordering works
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Four simple steps from cart to doorstep.
        </p>
      </div>
      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, i) => (
          <li key={step.title} className="rounded-2xl border border-border p-5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-foreground text-sm font-medium text-background">
              {i + 1}
            </span>
            <h3 className="mt-4 text-base font-medium text-foreground">
              {step.title}
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
              {step.description}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}
