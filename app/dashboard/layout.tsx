import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { isAdminSession } from "@/lib/require-admin";
import DashboardLayout from "@/features/dashboard/dashboard-layout";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardRouteLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  if (!isAdminSession(session)) redirect("/account/orders");

  return <DashboardLayout>{children}</DashboardLayout>;
}
