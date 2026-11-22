"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { getCartProducts } from "@/features/cart/actions";
import {
  capturePaypalCheckout,
  createPaypalCheckout,
} from "@/features/cart/payments";
import { placeOrder } from "@/features/cart/place-order";
import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js";
import { useCart } from "@/hooks/use-cart";
import type { StoreProduct } from "@/types";
import { TextureButton } from "@/components/ui/texture-button";
import { Input } from "@/components/ui/input";
import Skeleton from "@/components/shared/skeleton";
import { toast } from "sonner";
import {
  CHECKOUT_ENABLED,
  PAYMENT_FOLLOWUP,
  FREE_SHIPPING_LABEL,
  shippingFor,
  SHIPPING_REGION,
  SHIPPING_TRANSIT,
} from "@/constants/policies";
import { cn, formatPrice } from "@/lib/utils";
import { CONTACT_WHATSAPP_HREF } from "@/constants/contact";
import {
  CheckCircle,
  ChevronLeft,
  Lock,
  Truck,
} from "reicon-react";

const shippingMethods = [
  {
    id: "standard",
    label: "Standard delivery",
    detail: `${SHIPPING_TRANSIT} · ${SHIPPING_REGION}`,
    icon: Truck,
  },
] as const;

// Online methods we are adding. PayPal goes live automatically once configured
// (CHECKOUT_ENABLED); the rest stay "Coming soon" until they are built.
const comingSoonMethods = [
  { id: "card", label: "Credit / debit card", soon: true },
  { id: "paypal", label: "PayPal", soon: !CHECKOUT_ENABLED },
  { id: "gpay", label: "Google Pay", soon: true },
  { id: "applepay", label: "Apple Pay", soon: true },
].filter((m) => m.soon);

const inputClass =
  "h-11 rounded-lg border border-border bg-background px-3.5 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/70 focus:border-primary focus:ring-1 focus:ring-primary";

function SectionTitle({
  step,
  title,
}: {
  step: number;
  title: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
        {step}
      </span>
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
    </div>
  );
}

export default function CheckoutPage({
  user,
}: {
  user: { name: string; email: string };
}) {
  const [firstDefault, ...restName] = user.name.trim().split(/\s+/);
  const lastDefault = restName.join(" ");
  const { items, clear } = useCart();
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [fetchedFor, setFetchedFor] = useState<string | null>(null);
  const [shippingMethod, setShippingMethod] =
    useState<(typeof shippingMethods)[number]["id"]>("standard");
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [placedRef, setPlacedRef] = useState<string | null>(null);
  const checkoutKey = useRef<string | null>(null);

  const itemsKey = items.map((item) => item.productId).join(",");
  const loading = fetchedFor !== itemsKey;

  useEffect(() => {
    let cancelled = false;
    getCartProducts(items.map((item) => item.productId)).then((result) => {
      if (!cancelled) {
        setProducts(result);
        setFetchedFor(itemsKey);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [itemsKey, items]);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  const cartRows = items
    .map((item) => {
      const product = productById.get(item.productId);
      if (!product) return null;
      return { ...product, qty: item.qty, size: item.size };
    })
    .filter(
      (row): row is StoreProduct & { qty: number; size: string | null } =>
        row !== null,
    );

  const subtotal = cartRows.reduce(
    (sum, item) => sum + item.price * item.qty,
    0,
  );
  const shipping = shippingFor(subtotal);
  const total = subtotal + shipping;

  function readCustomer() {
    const form = document.getElementById("checkout-form") as HTMLFormElement;
    const f = new FormData(form);
    const v = (k: string) => String(f.get(k) ?? "").trim();
    return {
      customerName: `${v("firstName")} ${v("lastName")}`.trim(),
      customerPhone: v("phone"),
      address: `${v("address")}, ${v("city")}, ${v("zip")}, ${v("country")}`,
    };
  }

  async function handlePlaceOrder() {
    const form = document.getElementById("checkout-form") as HTMLFormElement;
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    if (pending) return;
    setPending(true);
    // One key per checkout, so a double-click or retry cannot create two orders.
    checkoutKey.current ??= crypto.randomUUID();
    try {
      const { orderId, ref } = await placeOrder({
        items: cartItems,
        customer: readCustomer(),
        checkoutKey: checkoutKey.current,
      });
      clear();
      setPlacedRef(ref);
      setPlacedOrderId(orderId);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We could not place your order. Please try again.",
      );
      setPending(false);
    }
  }

  const cartItems = items.map((item) => ({
    productId: item.productId,
    size: item.size,
    qty: item.qty,
  }));

  if (placedOrderId) {
    const ref = placedRef ?? placedOrderId.slice(-8).toUpperCase();
    const waText = encodeURIComponent(
      `Hi Prime Axus, I just placed order ${ref}.`,
    );
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-tertiary/10 text-tertiary">
          <CheckCircle size={32} />
        </span>
        <h1 className="mt-6 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {CHECKOUT_ENABLED ? "Order confirmed" : "Order placed"}
        </h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground sm:text-base">
          Thanks! Your order number is{" "}
          <span className="font-medium text-foreground">{ref}</span>.{" "}
          {CHECKOUT_ENABLED
            ? "Your order will be dispatched within 1–2 business days."
            : `We'll reach out on WhatsApp or email to confirm it and arrange payment. ${PAYMENT_FOLLOWUP} Nothing has been charged.`}
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <TextureButton
            render={<Link href={`/account/orders/${placedOrderId}`} />}
          >
            View order status
          </TextureButton>
          <TextureButton
            variant="secondary"
            render={<Link href="/products" />}
          >
            Continue shopping
          </TextureButton>
        </div>
        {!CHECKOUT_ENABLED && (
          <p className="mt-6 text-sm text-muted-foreground">
            Questions about your order? Message us on WhatsApp{" "}
            <a
              href={`${CONTACT_WHATSAPP_HREF}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline underline-offset-4"
            >
              (optional)
            </a>
            .
          </p>
        )}
      </main>
    );
  }

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-8">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-9 w-48" />
          <Skeleton className="mt-2 h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
          <div className="space-y-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-xl border border-border bg-card p-5 sm:p-6">
                <Skeleton className="h-7 w-40" />
                <div className="mt-4 space-y-3">
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-full" />
                  <Skeleton className="h-11 w-2/3" />
                </div>
              </div>
            ))}
          </div>
          <aside className="rounded-xl border border-border bg-card p-6 lg:sticky lg:top-24">
            <Skeleton className="h-5 w-32" />
            <div className="mt-4 space-y-4">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
            <Skeleton className="mt-5 h-9 w-full rounded-full" />
          </aside>
        </div>
      </main>
    );
  }

  if (cartRows.length === 0) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-24">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Your cart is empty
        </h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          Add something to your cart before checking out.
        </p>
        <TextureButton
          className="mt-8"
          render={<Link href="/products" />}
        >
          Browse products
        </TextureButton>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-8">
        <Link
          href="/cart"
          className="mb-3 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ChevronLeft size={16} />
          Back to cart
        </Link>
        <h1 className="text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] font-semibold tracking-tight text-foreground">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {CHECKOUT_ENABLED
            ? "Secure checkout — your details are sent over an encrypted connection."
            : "Place your order now. Online payment is coming soon; we'll contact you to confirm it and arrange payment."}
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[1fr_380px] lg:gap-10">
        <form
          id="checkout-form"
          className="space-y-6"
          onSubmit={(e) => e.preventDefault()}
        >
          <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <SectionTitle step={1} title="Contact" />
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="email"
                  className="text-sm font-medium text-foreground"
                >
                  Email address
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  readOnly
                  value={user.email}
                  className="h-11 rounded-lg bg-muted/50 px-3.5 text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  From your account. Order updates are sent here.
                </p>
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="phone"
                  className="text-sm font-medium text-foreground"
                >
                  Phone / WhatsApp number
                </label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="+1 555 000 0000"
                  className="h-11 rounded-lg px-3.5 text-sm"
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <SectionTitle step={2} title="Shipping address" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="firstName"
                  className="text-sm font-medium text-foreground"
                >
                  First name
                </label>
                <Input
                  id="firstName"
                  name="firstName"
                  required
                  defaultValue={firstDefault}
                  placeholder="Alex"
                  className="h-11 rounded-lg px-3.5 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="lastName"
                  className="text-sm font-medium text-foreground"
                >
                  Last name
                </label>
                <Input
                  id="lastName"
                  name="lastName"
                  required
                  defaultValue={lastDefault}
                  placeholder="Rivera"
                  className="h-11 rounded-lg px-3.5 text-sm"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label
                  htmlFor="address"
                  className="text-sm font-medium text-foreground"
                >
                  Street address
                </label>
                <Input
                  id="address"
                  name="address"
                  required
                  placeholder="128 Marlow Lane, Apt 4B"
                  className="h-11 rounded-lg px-3.5 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="city"
                  className="text-sm font-medium text-foreground"
                >
                  City
                </label>
                <Input
                  id="city"
                  name="city"
                  required
                  placeholder="San Francisco"
                  className="h-11 rounded-lg px-3.5 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="zip"
                    className="text-sm font-medium text-foreground"
                  >
                    ZIP / Postal
                  </label>
                  <Input
                    id="zip"
                    name="zip"
                    required
                    placeholder="94110"
                    className="h-11 rounded-lg px-3.5 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="country"
                    className="text-sm font-medium text-foreground"
                  >
                    Country
                  </label>
                  <select
                    id="country"
                    name="country"
                    defaultValue="US"
                    className={cn(inputClass, "w-full")}
                  >
                    <option value="US">United States</option>
                  </select>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <SectionTitle step={3} title="Delivery method" />
            <div className="space-y-3">
              {shippingMethods.map((method) => {
                const Icon = method.icon;
                const selected = shippingMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setShippingMethod(method.id)}
                    aria-pressed={selected}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-all",
                      selected
                        ? "border-primary bg-primary/5 ring-1 ring-primary"
                        : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid h-10 w-10 shrink-0 place-items-center rounded-full",
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        <Icon size={18} />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {method.label}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {method.detail}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {FREE_SHIPPING_LABEL}
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        selected ? "text-primary" : "text-foreground",
                      )}
                    >
                      {shipping === 0 ? "Free" : formatPrice(shipping)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <SectionTitle step={4} title="Payment" />
            <ul
              className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2"
              aria-label="Payment methods coming soon"
            >
              {comingSoonMethods.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground opacity-80"
                >
                  <span className="font-medium">{m.label}</span>
                  <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
                    Coming soon
                  </span>
                </li>
              ))}
            </ul>
            {CHECKOUT_ENABLED ? (
              <PayPalScriptProvider
                options={{
                  clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID ?? "",
                  currency: "USD",
                  intent: "capture",
                }}
              >
                <p className="mb-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock size={13} />
                  Pay with PayPal, a debit or credit card. Your card details
                  go straight to PayPal; we never see or store them.
                </p>
                <PayPalButtons
                  style={{ layout: "vertical", shape: "rect" }}
                  disabled={pending || cartRows.length === 0}
                  onClick={(_data, actions) => {
                    const form = document.getElementById(
                      "checkout-form",
                    ) as HTMLFormElement;
                    if (!form.checkValidity()) {
                      form.reportValidity();
                      return actions.reject();
                    }
                    return actions.resolve();
                  }}
                  createOrder={() => createPaypalCheckout(cartItems)}
                  onApprove={async (data) => {
                    const toastId = toast.loading("Confirming your payment...");
                    try {
                      const { orderId } = await capturePaypalCheckout({
                        paypalOrderId: data.orderID,
                        customer: readCustomer(),
                        items: cartItems,
                      });
                      clear();
                      setPlacedOrderId(orderId);
                      toast.success("Order placed", { id: toastId });
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "We could not confirm your payment",
                        { id: toastId },
                      );
                    }
                  }}
                  onError={() =>
                    toast.error("Payment could not be started. Please try again.")
                  }
                />
              </PayPalScriptProvider>
            ) : (
              <div className="rounded-xl border border-border bg-muted/40 p-4 text-sm leading-6 text-muted-foreground">
                <p className="flex items-center gap-2 font-medium text-foreground">
                  <Lock size={15} />
                  Online payment is coming soon
                </p>
                <p className="mt-1">
                  Place your order now and nothing is charged. After you place
                  it, we&apos;ll reach out on WhatsApp or email to confirm it.{" "}
                  {PAYMENT_FOLLOWUP} If you have any questions, you can ask us
                  on WhatsApp. We never collect card details on this site.
                </p>
                <TextureButton
                  type="button"
                  className="mt-4 w-full"
                  disabled={pending}
                  onClick={handlePlaceOrder}
                >
                  {pending ? "Placing order..." : "Place order"}
                </TextureButton>
              </div>
            )}
          </section>

        </form>

        <aside className="rounded-xl border border-border bg-card p-6 lg:sticky lg:top-24">
          <h2 className="mb-4 text-base font-semibold text-foreground">
            Order summary
          </h2>

          <div className="space-y-4">
            {cartRows.map((item) => (
              <div
                key={`${item.id}:${item.size ?? ""}`}
                className="flex items-center gap-3"
              >
                <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {item.image ? (
                    <Image
                      fill
                      sizes="48px"
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                      No img
                    </div>
                  )}
                  <span className="absolute -right-0 -top-0 grid h-4 w-4 place-items-center rounded-full bg-foreground text-[9px] font-semibold text-background">
                    {item.qty}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {item.type ?? item.category}
                    {item.size ? ` · Size ${item.size}` : ""}
                  </p>
                </div>
                <span className="text-sm font-medium text-foreground">
                  {formatPrice(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-medium text-foreground">
                {formatPrice(subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Shipping</span>
              <span className="font-medium text-foreground">
                {shipping === 0 ? "Free" : formatPrice(shipping)}
              </span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Service fee</span>
              <span className="font-medium text-foreground">
                {formatPrice(0)}
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <span className="text-base font-medium text-foreground">Total</span>
            <span className="text-lg font-medium text-foreground">
              {formatPrice(total)}
            </span>
          </div>

          <p className="mt-5 text-center text-xs text-muted-foreground">
            {CHECKOUT_ENABLED
              ? "Complete your payment in the Payment step."
              : "Place your order in the Payment step. No payment is taken yet."}
          </p>


        </aside>
      </div>
    </main>
  );
}
