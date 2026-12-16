"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, RotateCcw, Search, Soup } from "lucide-react";
import { apiGet, type Product } from "@/lib/api";
import { OrderModal, ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton, inputClass } from "@/components/shared";
import { cn } from "@/lib/utils";

const CATEGORIES = ["All", "Chotpoti", "Fuska"] as const;

function BrowseInner() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "All";
  const initialLocation = searchParams.get("location") || "All";

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<string>(CATEGORIES.includes(initialCategory as never) ? initialCategory : "All");
  const [location, setLocation] = useState<string>(initialLocation);
  const [locations, setLocations] = useState<string[]>([]);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, category, location, minPrice, maxPrice, sort]);

  // Distinct locations of approved items, from the backend.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiGet<string[]>("/api/products/locations");
        if (!cancelled) setLocations(res.data || []);
      } catch {
        if (!cancelled) setLocations([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const query = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "12", sort });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (category !== "All") params.set("category", category);
    if (location && location !== "All") params.set("location", location);
    if (minPrice) params.set("minPrice", minPrice);
    if (maxPrice) params.set("maxPrice", maxPrice);
    return params.toString();
  }, [page, sort, debouncedSearch, category, location, minPrice, maxPrice]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await apiGet<Product[]>(`/api/products?${query}`);
        if (cancelled) return;
        setProducts(res.data);
        setTotalPages(res.pagination?.totalPages || 1);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Couldn't load products");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [query, reloadKey]);

  const reset = () => {
    setSearch("");
    setCategory("All");
    setLocation("All");
    setMinPrice("");
    setMaxPrice("");
    setSort("newest");
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-black tracking-tight">Browse Chotpoti</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Every live dish below has passed admin review. Search, filter by price, and order — no real online payment needed.
      </p>

      <div className="mt-6 grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_0.75fr_0.75fr_1fr_auto]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <span className="sr-only">Search by name</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes…"
            className={cn(inputClass, "pl-9")}
          />
        </label>
        <select value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} aria-label="Filter by location">
          <option value="All">All locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
          {location !== "All" && !locations.includes(location) ? (
            <option value={location}>{location}</option>
          ) : null}
        </select>
        <input value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="Min price (৳)" inputMode="numeric" className={inputClass} aria-label="Minimum price" />
        <input value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="Max price (৳)" inputMode="numeric" className={inputClass} aria-label="Maximum price" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className={inputClass} aria-label="Sort products">
          <option value="featured">Featured</option>
          <option value="newest">Newest first</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
        </select>
        <Button variant="outline" onClick={reset}>
          <RotateCcw className="h-4 w-4" /> Reset
        </Button>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full px-4 py-1.5 text-sm font-semibold transition",
              category === c
                ? "bg-red-700 text-white"
                : "border border-border bg-card hover:border-red-300"
            )}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          <p>{error}</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>
        </div>
      ) : products.length === 0 ? (
        <div className="mt-6">
          <EmptyState title="Nothing on the plate matches" message="Try a different search or widen the price range. New approved dishes appear here as soon as they're reviewed.">
            <Soup className="h-6 w-6 text-muted-foreground" />
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} onOrder={setSelected} />
            ))}
          </div>
          {totalPages > 1 ? (
            <div className="mt-8 flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="h-4 w-4" /> Prev
              </Button>
              <span className="text-sm font-medium">Page {page} of {totalPages}</span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          ) : null}
        </>
      )}

      <OrderModal product={selected} onClose={() => setSelected(null)} />
    </main>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<main className="mx-auto max-w-7xl px-4 py-8"><Skeleton className="h-96" /></main>}>
      <BrowseInner />
    </Suspense>
  );
}
