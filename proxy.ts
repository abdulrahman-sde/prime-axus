import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { safeNext } from "@/lib/safe-next";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.user.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/account/orders", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/login") {
    const session = await auth.api.getSession({ headers: request.headers });
    if (session) {
      const to = session.user.role === "ADMIN" ? "/dashboard" : "/account/orders";
      return NextResponse.redirect(new URL(to, request.url));
    }
    return NextResponse.next();
  }

  // Customer pages: sign in first, then come back.
  if (pathname.startsWith("/account/orders") || pathname === "/checkout") {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      const loginUrl = new URL("/account/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (pathname === "/account/login" || pathname === "/account/signup") {
    const session = await auth.api.getSession({ headers: request.headers });
    if (session) {
      const fallback =
        session.user.role === "ADMIN" ? "/dashboard" : "/account/orders";
      const to = safeNext(request.nextUrl.searchParams.get("next"), fallback);
      return NextResponse.redirect(new URL(to, request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/login",
    "/checkout",
    "/account/:path*",
  ],
};
