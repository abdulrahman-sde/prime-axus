"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import DataTablePagination from "@/components/shared/DataTablePagination";
import SidebarToggle from "@/components/shared/SidebarToggle";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePagination } from "@/hooks/usePagination";
import { toast } from "sonner";
import {
  Check,
  Clock,
  DollarCircle,
  Edit,
  Eye,
  Search,
  TrendUp,
  X,
} from "reicon-react";
import { cn, formatPrice } from "@/lib/utils";
import { updateOrderStatus } from "@/features/orders/actions";
import { CARRIERS } from "@/lib/tracking";

const PAGE_SIZE = 10;

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="#25D366"
      aria-hidden="true"
    >
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.04 21.8a9.9 9.9 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 0 1-1.51-5.26c0-5.45 4.44-9.88 9.89-9.88a9.82 9.82 0 0 1 6.99 2.9 9.82 9.82 0 0 1 2.89 6.99c0 5.45-4.44 9.88-9.89 9.88M20.52 3.45A11.8 11.8 0 0 0 12.04 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 0 0 5.68 1.45h.01c6.55 0 11.89-5.34 11.89-11.89 0-3.18-1.24-6.16-3.48-8.4" />
    </svg>
  );
}

function GmailIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M1.64 21h3.82v-9.27L0 7.64v11.73C0 20.27.73 21 1.64 21"
      />
      <path
        fill="#34A853"
        d="M18.54 21h3.82c.9 0 1.64-.73 1.64-1.64V7.64l-5.46 4.09"
      />
      <path
        fill="#FBBC04"
        d="M18.54 4.64v7.09L24 7.64V5.46c0-2.02-2.31-3.17-3.92-1.96"
      />
      <path
        fill="#EA4335"
        d="M5.46 11.73V4.64L12 9.55l6.54-4.91v7.09L12 16.64"
      />
      <path
        fill="#C5221F"
        d="M0 5.46v2.18l5.46 4.09V4.64L3.92 3.5C2.31 2.29 0 3.44 0 5.46"
      />
    </svg>
  );
}

function ContactButtons({
  order,
  showLabels = false,
}: {
  order: DashboardOrder;
  showLabels?: boolean;
}) {
  const cls = cn(
    "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-border text-xs font-medium text-foreground transition-colors hover:bg-muted",
    showLabels ? "px-3" : "w-8",
  );
  return (
    <div className="flex items-center gap-1.5">
      <a
        href={order.emailHref}
        className={cls}
        title="Email customer"
        aria-label="Email customer"
      >
        <GmailIcon />
        {showLabels && "Email"}
      </a>
      {order.whatsappHref && (
        <a
          href={order.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className={cls}
          title="WhatsApp customer"
          aria-label="WhatsApp customer"
        >
          <WhatsAppIcon />
          {showLabels && "WhatsApp"}
        </a>
      )}
    </div>
  );
}

export interface DashboardOrderItem {
  name: string;
  quantity: number;
  price: number;
  size: string | null;
  image: string | null;
}

export interface DashboardOrder {
  id: string;
  displayId: string;
  customer: { name: string; email: string };
  phone: string | null;
  emailHref: string;
  whatsappHref: string | null;
  items: DashboardOrderItem[];
  date: string;
  total: number;
  shipping: number;
  status: string;
  address: string;
  trackingCarrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
}

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "PAID", label: "Paid" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
] as const;

const statusStyles: Record<string, string> = {
  Pending: "bg-warning/10 text-warning",
  Paid: "bg-info/10 text-info",
  Shipped: "bg-info/10 text-info",
  Delivered: "bg-tertiary/10 text-tertiary",
  Cancelled: "bg-error/10 text-error",
};

export default function OrdersPage({
  summary,
  orders,
}: {
  summary: {
    totalSales: string;
    pendingOrders: number;
    fulfillmentRate: string;
  };
  orders: DashboardOrder[];
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<string>("");
  const [draftCarrier, setDraftCarrier] = useState<string>("USPS");
  const [draftTracking, setDraftTracking] = useState<string>("");
  const [detailOrder, setDetailOrder] = useState<DashboardOrder | null>(null);
  const [pending, startTransition] = useTransition();

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter(
      (order) =>
        order.displayId.toLowerCase().includes(term) ||
        order.id.toLowerCase().includes(term) ||
        order.customer.name.toLowerCase().includes(term) ||
        order.customer.email.toLowerCase().includes(term) ||
        order.items.some((item) => item.name.toLowerCase().includes(term)),
    );
  }, [orders, search]);

  const { page, totalPages, setPage, start, end } = usePagination(
    filteredOrders.length,
    PAGE_SIZE,
  );
  const pageOrders = filteredOrders.slice(start - 1, end);

  function saveStatus(id: string) {
    const toastId = toast.loading("Updating status...");
    startTransition(async () => {
      try {
        await updateOrderStatus(id, draftStatus, {
          carrier: draftCarrier,
          trackingNumber: draftTracking,
        });
        setEditingId(null);
        router.refresh();
        toast.success("Status updated", { id: toastId });
      } catch {
        toast.error("Failed to update status", { id: toastId });
      }
    });
  }

  function startEdit(order: DashboardOrder) {
    setEditingId(order.id);
    setDraftStatus(order.status.toUpperCase());
    setDraftCarrier(order.trackingCarrier ?? "USPS");
    setDraftTracking(order.trackingNumber ?? "");
  }

  function renderStatusCell(order: DashboardOrder) {
    if (editingId !== order.id) {
      return (
        <span
          className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
            statusStyles[order.status] || "bg-muted text-muted-foreground"
          }`}
        >
          {order.status}
        </span>
      );
    }
    return (
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={draftStatus}
          onChange={(e) => setDraftStatus(e.target.value)}
          autoFocus
          aria-label="Order status"
          className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground outline-none transition-colors focus:border-primary"
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {draftStatus === "SHIPPED" && (
          <>
            <select
              value={draftCarrier}
              onChange={(e) => setDraftCarrier(e.target.value)}
              aria-label="Carrier"
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary"
            >
              {CARRIERS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              value={draftTracking}
              onChange={(e) => setDraftTracking(e.target.value)}
              placeholder="Tracking number"
              aria-label="Tracking number"
              maxLength={40}
              className="w-36 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary"
            />
          </>
        )}
      </div>
    );
  }

  function renderActions(order: DashboardOrder) {
    if (editingId === order.id) {
      return (
        <>
          <button
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
            onClick={() => setEditingId(null)}
            disabled={pending}
            aria-label="Cancel"
          >
            <X size={18} />
          </button>
          <button
            className="rounded-md bg-primary p-1.5 text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            onClick={() => saveStatus(order.id)}
            disabled={pending}
            aria-label="Save status"
          >
            {pending ? (
              <span className="block h-[18px] w-[18px] animate-spin rounded-full border-2 border-primary-foreground border-t-transparent" />
            ) : (
              <Check size={18} />
            )}
          </button>
        </>
      );
    }
    return (
      <>
        <button
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={() => setDetailOrder(order)}
          aria-label={`View order ${order.displayId}`}
        >
          <Eye size={18} />
        </button>
        <button
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onClick={() => startEdit(order)}
          aria-label={`Change status of order ${order.displayId}`}
        >
          <Edit size={18} />
        </button>
      </>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex h-18 items-center border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 lg:px-10">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarToggle className="-ml-2 shrink-0" />
            <div className="flex min-w-0 flex-col">
              <h2 className="truncate text-base font-semibold text-foreground sm:text-lg">
                Order Management
              </h2>
              <p className="hidden text-sm text-muted-foreground sm:block">
                Review and fulfill your recent sales.
              </p>
            </div>
          </div>
          <div className="relative hidden md:block">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/70"
            />
            <input
              className="w-64 rounded-lg border border-border bg-muted py-2 pl-10 pr-4 text-sm outline-none transition-all focus:border-primary focus:ring-1 focus:ring-primary"
              placeholder="Search order ID or customer..."
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          <div className="mb-8 grid gap-4 sm:gap-6 md:grid-cols-3">
            {[
              {
                label: "Total Sales",
                value: summary.totalSales,
                icon: DollarCircle,
                iconClass: "bg-primary/10 text-primary",
              },
              {
                label: "Pending Orders",
                value: String(summary.pendingOrders),
                icon: Clock,
                iconClass: "bg-warning/10 text-warning",
              },
              {
                label: "Fulfillment",
                value: summary.fulfillmentRate,
                icon: TrendUp,
                iconClass: "bg-tertiary/10 text-tertiary",
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border bg-card p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="truncate text-xs font-medium uppercase  text-muted-foreground">
                      {stat.label}
                    </p>
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        stat.iconClass,
                      )}
                    >
                      <Icon size={16} />
                    </span>
                  </div>
                  <p className="mt-2 truncate font-inter text-2xl font-semibold tracking-tight tabular-nums text-foreground">
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>

          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 py-24 text-center">
              <p className="text-base font-medium text-foreground">
                No orders yet
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Orders placed on the storefront will appear here.
              </p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 py-24 text-center">
              <p className="text-base font-medium text-foreground">
                No orders match &quot;{search.trim()}&quot;
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try a different order ID, customer name, or product.
              </p>
              <button
                className="mt-4 border border-border px-4 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
              {/* Desktop and tablet: one line per order */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[1040px] border-collapse text-left">
                  <thead className="border-b border-border bg-muted">
                    <tr>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Order
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Customer
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Phone
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Contact
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Product
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Qty
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Date
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Total
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                        Status
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pageOrders.map((order) => {
                      const first = order.items[0];
                      const extraCount = order.items.length - 1;
                      const totalQty = order.items.reduce(
                        (sum, item) => sum + item.quantity,
                        0,
                      );
                      return (
                        <tr
                          key={order.id}
                          className="transition-colors hover:bg-muted/50"
                        >
                          <td className="whitespace-nowrap px-4 py-3 text-sm font-semibold text-foreground">
                            {order.displayId}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm">
                            <div className="max-w-[200px] truncate font-medium text-foreground">
                              {order.customer.name}
                            </div>
                            <div className="max-w-[200px] truncate text-xs text-muted-foreground">
                              {order.customer.email}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-muted-foreground">
                            {order.phone ?? "\u2014"}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm">
                            <ContactButtons order={order} />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm">
                            <div className="flex items-center gap-3">
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border">
                                {first?.image ? (
                                  <Image
                                    fill
                                    sizes="40px"
                                    className="h-full w-full object-cover"
                                    src={first.image}
                                    alt=""
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                                    No img
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0 max-w-[220px]">
                                <span className="block truncate text-foreground">
                                  {first?.name ?? "\u2014"}
                                </span>
                                {extraCount > 0 && (
                                  <span className="text-xs text-muted-foreground">
                                    +{extraCount} more
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm tabular-nums text-foreground">
                            {totalQty}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-foreground">
                            {order.date}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm font-medium tabular-nums text-foreground">
                            {formatPrice(order.total)}
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-sm">
                            {renderStatusCell(order)}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-sm">
                            <div className="flex items-center justify-end gap-1">
                              {renderActions(order)}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile: one card per order */}
              <ul className="divide-y divide-border md:hidden">
                {pageOrders.map((order) => {
                  const first = order.items[0];
                  const extraCount = order.items.length - 1;
                  return (
                    <li key={order.id} className="space-y-3 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground">
                            {order.displayId}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {order.date} · {formatPrice(order.total)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {renderActions(order)}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border">
                          {first?.image ? (
                            <Image
                              fill
                              sizes="44px"
                              className="h-full w-full object-cover"
                              src={first.image}
                              alt=""
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm text-foreground">
                            {first?.name ?? "\u2014"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Qty {first?.quantity ?? 0}
                            {extraCount > 0 && ` +${extraCount} more`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-foreground">
                            {order.customer.name}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {order.customer.email}
                            {order.phone ? ` · ${order.phone}` : ""}
                          </p>
                        </div>
                        <ContactButtons order={order} />
                      </div>

                      <div>{renderStatusCell(order)}</div>
                    </li>
                  );
                })}
              </ul>

              {filteredOrders.length > PAGE_SIZE && (
                <DataTablePagination
                  page={page}
                  totalPages={totalPages}
                  totalItems={filteredOrders.length}
                  start={start}
                  end={end}
                  onPageChange={setPage}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <Dialog
        open={detailOrder !== null}
        onOpenChange={(open) => {
          if (!open) setDetailOrder(null);
        }}
      >
        <DialogContent>
          {detailOrder && (
            <>
              <DialogHeader>
                <DialogTitle>Order {detailOrder.displayId}</DialogTitle>
                <DialogDescription>Placed {detailOrder.date}</DialogDescription>
              </DialogHeader>

              <div className="space-y-5 text-sm">
                <div className="grid grid-cols-2 gap-4 rounded-lg border border-border bg-muted/40 p-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Customer</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {detailOrder.customer.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {detailOrder.customer.email}
                    </p>
                    {detailOrder.phone && (
                      <p className="text-xs text-muted-foreground">
                        {detailOrder.phone}
                      </p>
                    )}
                    <div className="mt-2">
                      <ContactButtons order={detailOrder} showLabels />
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    <span
                      className={`mt-1 inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                        statusStyles[detailOrder.status] ||
                        "bg-muted text-muted-foreground"
                      }`}
                    >
                      {detailOrder.status}
                    </span>
                  </div>
                  {detailOrder.trackingNumber && (
                    <div className="col-span-2">
                      <p className="text-xs text-muted-foreground">Tracking</p>
                      <p className="mt-0.5 text-foreground">
                        {detailOrder.trackingCarrier} ·{" "}
                        {detailOrder.trackingNumber}
                      </p>
                    </div>
                  )}
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground">
                      Shipping address
                    </p>
                    <p className="mt-0.5 text-foreground">
                      {detailOrder.address}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  {detailOrder.items.map((item, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                        {item.image ? (
                          <Image
                            fill
                            sizes="40px"
                            src={item.image}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">
                            No img
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.name}
                          {item.size ? ` (Size ${item.size})` : ""}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatPrice(item.price)} × {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-medium text-foreground">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-border pt-3 text-sm">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span className="font-medium text-foreground">
                      {formatPrice(detailOrder.total - detailOrder.shipping)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span className="font-medium text-foreground">
                      {detailOrder.shipping === 0
                        ? "Free"
                        : formatPrice(detailOrder.shipping)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-2">
                    <span className="font-semibold text-foreground">Total</span>
                    <span className="text-base font-medium text-foreground">
                      {formatPrice(detailOrder.total)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
