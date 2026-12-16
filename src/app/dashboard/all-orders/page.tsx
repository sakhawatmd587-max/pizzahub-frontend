"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiGet, formatDate, formatMoney, type Order } from "@/lib/api";
import { ProductImage } from "@/components/product-card";
import { EmptyState, LoadingRows, StatusBadge, cardClass, inputClass } from "@/components/shared";
import { cn } from "@/lib/utils";

const FILTERS = ["all", "pending", "accepted", "completed", "cancelled"] as const;

export default function AllOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filter !== "all") params.set("status", filter);
    if (debounced) params.set("search", debounced);
    try {
      const res = await apiGet<Order[]>(`/api/orders/admin/all?${params.toString()}`);
      setOrders(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load orders");
    } finally {
      setLoading(false);
    }
  }, [filter, debounced]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn(
              "rounded-full px-3.5 py-1.5 text-sm font-semibold capitalize transition",
              filter === f ? "bg-red-700 text-white" : "border border-border bg-card hover:border-red-300"
            )}
          >
            {f}
          </button>
        ))}
        <label className="relative ml-auto block w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <span className="sr-only">Search orders</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product, customer, vendor…" className={cn(inputClass, "pl-9")} />
        </label>
      </div>

      {loading ? (
        <LoadingRows rows={5} />
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>
      ) : orders.length === 0 ? (
        <EmptyState title="No orders match" message="Try another status filter or search term." />
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <article key={o._id} className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage product={{ _id: o.productId, name: o.productName, description: "", price: o.price, category: "Fuska", image: o.productImage, vendorId: o.vendorId, status: "approved" }} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold tracking-tight">{o.productName}</p>
                  <p className="text-sm text-muted-foreground">
                    {o.customerName || "Customer"} ({o.customerEmail || ""}) → {o.vendorName || "Vendor"}
                  </p>
                  <p className="text-xs text-muted-foreground">Qty {o.quantity} · {formatDate(o.createdAt)} · Demo payment, not charged</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-extrabold">{formatMoney(o.totalAmount)}</span>
                <StatusBadge status={o.status} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
