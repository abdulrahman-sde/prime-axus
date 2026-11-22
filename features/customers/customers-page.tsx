"use client";

import { useState } from "react";
import DataTablePagination from "@/components/shared/DataTablePagination";
import SidebarToggle from "@/components/shared/SidebarToggle";
import { usePagination } from "@/hooks/usePagination";
import { formatPrice } from "@/lib/utils";
import { Search } from "reicon-react";

const PAGE_SIZE = 10;

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  joined: string;
  orders: number;
  spent: number;
  lastOrder: string | null;
}

export default function CustomersPage({
  customers,
}: {
  customers: CustomerRow[];
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const filtered = q
    ? customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q),
      )
    : customers;

  const { page, totalPages, setPage, start, end } = usePagination(
    filtered.length,
    PAGE_SIZE,
  );
  const rows = filtered.slice(start - 1, end);
  const totalSpent = customers.reduce((sum, c) => sum + c.spent, 0);
  const buyers = customers.filter((c) => c.orders > 0).length;

  return (
    <>
      <header className="sticky top-0 z-10 flex h-18 items-center border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center px-4 sm:px-8 lg:px-10">
          <SidebarToggle className="-ml-2 shrink-0" />
          <h1 className="ml-2 text-base font-semibold sm:text-lg">Customers</h1>
        </div>
      </header>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: "Total customers", value: String(customers.length) },
            { label: "Have ordered", value: String(buyers) },
            { label: "Lifetime sales", value: formatPrice(totalSpent) },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold text-foreground">
                {s.value}
              </p>
            </div>
          ))}
        </div>

        <div className="relative mb-4 max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name or email"
            aria-label="Search customers"
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </div>

        <div className="overflow-hidden rounded-xl border border-border bg-background">
          {filtered.length === 0 ? (
            <p className="px-6 py-16 text-center text-sm text-muted-foreground">
              {customers.length === 0
                ? "No customers yet. They appear here when someone signs up."
                : "No customers match your search."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-muted text-sm uppercase tracking-wider text-muted-foreground">
                    <th className="px-6 py-4 font-medium">Customer</th>
                    <th className="px-6 py-4 font-medium">Joined</th>
                    <th className="px-6 py-4 font-medium">Orders</th>
                    <th className="px-6 py-4 font-medium">Spent</th>
                    <th className="px-6 py-4 font-medium">Last order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((c) => (
                    <tr key={c.id} className="hover:bg-muted/50">
                      <td className="px-6 py-4">
                        <p className="text-sm font-semibold text-foreground">
                          {c.name}
                        </p>
                        <a
                          href={`mailto:${c.email}`}
                          className="text-xs text-muted-foreground hover:underline"
                        >
                          {c.email}
                        </a>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {c.joined}
                      </td>
                      <td className="px-6 py-4 text-sm">{c.orders}</td>
                      <td className="px-6 py-4 text-sm font-medium">
                        {formatPrice(c.spent)}
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {c.lastOrder ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {filtered.length > PAGE_SIZE && (
            <DataTablePagination
              page={page}
              totalPages={totalPages}
              totalItems={filtered.length}
              start={start}
              end={end}
              onPageChange={setPage}
            />
          )}
        </div>
      </div>
    </>
  );
}
