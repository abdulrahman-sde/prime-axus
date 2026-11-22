import { requireAdmin } from "@/lib/require-admin";
import { prisma } from "@/lib/prisma";
import CustomersPage from "@/features/customers/customers-page";

export const dynamic = "force-dynamic";

export default async function CustomersRoute() {
  await requireAdmin();

  const [users, totals] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, createdAt: true },
    }),
    // Cancelled orders don't count towards what a customer has spent.
    prisma.order.groupBy({
      by: ["userId"],
      where: { userId: { not: null } },
      _count: { _all: true },
      _sum: { total: true },
      _max: { createdAt: true },
    }),
  ]);
  const byUser = new Map(totals.map((t) => [t.userId, t]));
  const spent = await prisma.order.groupBy({
    by: ["userId"],
    where: { userId: { not: null }, status: { not: "CANCELLED" } },
    _sum: { total: true },
  });
  const spentBy = new Map(spent.map((s) => [s.userId, s._sum.total?.toNumber() ?? 0]));

  return (
    <CustomersPage
      customers={users.map((u) => {
        const t = byUser.get(u.id);
        return {
          id: u.id,
          name: u.name?.trim() || "—",
          email: u.email,
          joined: u.createdAt.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          }),
          orders: t?._count._all ?? 0,
          spent: spentBy.get(u.id) ?? 0,
          lastOrder: t?._max.createdAt
            ? t._max.createdAt.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : null,
        };
      })}
    />
  );
}
