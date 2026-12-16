"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import { apiGet, apiPatch, formatDate, formatMoney, type Product } from "@/lib/api";
import { ProductImage } from "@/components/product-card";
import { EmptyState, LoadingRows, cardClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";

export default function ProductApprovalsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<Product[]>("/api/products/admin/pending");
      setProducts(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load pending products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (p: Product, status: "approved" | "rejected") => {
    setBusyId(p._id);
    try {
      await apiPatch(`/api/products/${p._id}/status`, { status });
      toast(status === "approved" ? `“${p.name}” is now live.` : `“${p.name}” rejected.`);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update this product", "error");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>;

  return (
    <div>
      {products.length === 0 ? (
        <EmptyState title="All caught up" message="No products are waiting for review right now." />
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <article key={p._id} className={`${cardClass} flex flex-col gap-3 p-4 lg:flex-row lg:items-center`}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage product={p} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold tracking-tight">{p.name} <span className="font-normal text-muted-foreground">· {p.category} · {formatMoney(p.price)}</span></p>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Vendor: {p.vendorName || "—"} ({p.vendorEmail || ""}) · Submitted {formatDate(p.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="bg-green-700 text-white hover:bg-green-600"
                  disabled={busyId === p._id}
                  onClick={() => decide(p, "approved")}
                >
                  <Check className="h-4 w-4" /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === p._id}
                  onClick={() => decide(p, "rejected")}
                  className="text-red-700 hover:text-red-600"
                >
                  <X className="h-4 w-4" /> Reject
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
