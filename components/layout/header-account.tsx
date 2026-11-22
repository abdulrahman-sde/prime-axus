"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, User } from "reicon-react";
import {
  Menu,
  MenuItem,
  MenuLinkItem,
  MenuPopup,
  MenuPositioner,
  MenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

/** Desktop header: Orders link plus an Account menu, or a Sign in link. */
export default function HeaderAccount() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return null;

  if (!session) {
    return (
      <Link
        href="/account/login"
        className="hidden items-center gap-2 rounded-full px-3 py-2 text-foreground transition-colors hover:bg-muted md:flex"
      >
        <User size={20} />
        <span className="text-sm font-medium">Sign in</span>
      </Link>
    );
  }

  const isAdmin = (session.user as { role?: string }).role === "ADMIN";

  return (
    <>
      <Link
        href="/account/orders"
        className="hidden items-center rounded-full px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted md:flex"
      >
        Orders
      </Link>
      <Menu>
        <MenuTrigger className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted md:flex">
          <User size={20} />
          Account
          <ChevronDown size={14} />
        </MenuTrigger>
        <MenuPositioner align="end">
          <MenuPopup className="min-w-48">
            <p className="truncate px-3 py-2 text-xs text-muted-foreground">
              {session.user.email}
            </p>
            <div className="mx-2 my-1 h-px bg-border" />
            <MenuLinkItem render={<Link href="/account/orders">My orders</Link>} />
            {isAdmin && (
              <MenuLinkItem render={<Link href="/dashboard">Dashboard</Link>} />
            )}
            <MenuItem
              onClick={async () => {
                await authClient.signOut();
                router.push("/");
                router.refresh();
              }}
            >
              Sign out
            </MenuItem>
          </MenuPopup>
        </MenuPositioner>
      </Menu>
    </>
  );
}
