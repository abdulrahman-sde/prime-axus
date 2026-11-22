"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";

const linkClass =
  "text-left text-sm text-muted-foreground transition-all hover:text-foreground hover:underline";

const links = [
  { label: "About Us", href: "/about" },
  { label: "Help Center", href: "/contact" },
  { label: "Track Your Order", href: "/track-order" },
  { label: "Shipping & Delivery", href: "/shipping-policy" },
  { label: "Returns & Refunds", href: "/return-policy" },
  { label: "Contact Us", href: "/contact" },
];

export default function FooterSupportLinks() {
  const { data: session } = authClient.useSession();
  return (
    <>
      {links.map((link) => (
        <Link
          key={link.label}
          href={
            link.href === "/track-order" && session
              ? "/account/orders"
              : link.href
          }
          className={linkClass}
        >
          {link.label}
        </Link>
      ))}
    </>
  );
}
