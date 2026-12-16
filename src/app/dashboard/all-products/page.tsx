"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiGet, formatDate, formatMoney, type Product } from "@/lib/api";
import { ProductImage } from "@/components/product-card";
import { EmptyState, LoadingRows, StatusBadge, cardClass, inputClass } from "@/components/shared";
import { cn } from "@/lib/utils";

const FILTERS = ["all", "pending", "approved", "rejected"] as const;

export default function AllProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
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
      const res = await apiGet<Product[]>(`/api/products/admin/all?${params.toString()}`);
      setProducts(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load products");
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
          <span className="sr-only">Search products</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name…" className={cn(inputClass, "pl-9")} />
        </label>
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>
      ) : products.length === 0 ? (
        <EmptyState title="No products match" message="Try another filter or search term." />
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <article key={p._id} className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
              <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                <ProductImage product={p} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold tracking-tight">{p.name}</p>
                <p className="text-sm text-muted-foreground">
                  {p.category} · {formatMoney(p.price)} · by {p.vendorName || "—"} · {formatDate(p.createdAt)}
                </p>
              </div>
              <StatusBadge status={p.status} />
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
