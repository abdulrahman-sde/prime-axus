import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import CheckoutPage from "@/features/checkout/checkout-page";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutRoute() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/account/login?next=/checkout");
  return (
    <CheckoutPage
      user={{ name: session.user.name ?? "", email: session.user.email }}
    />
  );
}
