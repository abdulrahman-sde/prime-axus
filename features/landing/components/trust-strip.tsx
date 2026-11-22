import {
  CHECKOUT_ENABLED,
  RETURN_WINDOW_DAYS,
  SHIPPING_FLAT_RATE,
} from "@/constants/policies";
import { Headset, RotateLeft, ShieldCheck, Truck } from "reicon-react";

const FEATURES = [
  {
    icon: Truck,
    title: "Free shipping",
    description: SHIPPING_FLAT_RATE === 0 ? "Free standard shipping on every order" : `$${SHIPPING_FLAT_RATE} flat shipping on every order`,
  },
  {
    icon: ShieldCheck,
    title: CHECKOUT_ENABLED ? "Secure payments" : "Every order confirmed",
    description: CHECKOUT_ENABLED
      ? "Card details are never stored by us"
      : "We contact you to confirm and arrange payment",
  },
  {
    icon: RotateLeft,
    title: "Easy returns",
    description: `${RETURN_WINDOW_DAYS}-day return policy`,
  },
  {
    icon: Headset,
    title: "Real support",
    description: "Replies within 1 business day",
  },
];

export default function TrustStrip() {
  return (
    <section className="border-b border-border bg-card">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted">
              <Icon size={18} className="text-foreground" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">{title}</p>
              <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
