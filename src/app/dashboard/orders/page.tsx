"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiGet, apiPatch, formatDate, formatMoney, type Order } from "@/lib/api";
import { ProductImage } from "@/components/product-card";
import { ConfirmDialog, EmptyState, LoadingRows, StatusBadge, cardClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<Order[]>("/api/orders/my");
      setOrders(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await apiPatch(`/api/orders/${target._id}/cancel`, {});
      toast("Order cancelled.");
      setTarget(null);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't cancel this order", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>;

  return (
    <div>
      {orders.length === 0 ? (
        <EmptyState title="No orders yet" message="When you order Chotpoti or Fuska, it will show up here with live status from the vendor.">
          <Link href="/browse"><Button className="bg-red-700 text-white hover:bg-red-600">Browse dishes</Button></Link>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <article key={o._id} className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                <ProductImage product={{ _id: o.productId, name: o.productName, description: "", price: o.price, category: "Fuska", image: o.productImage, vendorId: o.vendorId, status: "approved" }} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold tracking-tight">{o.productName}</p>
                <p className="text-sm text-muted-foreground">
                  by {o.vendorName || "Vendor"} · Qty {o.quantity} · {formatDate(o.createdAt)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">Demo payment · no card charged</p>
              </div>
              <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                <span className="font-extrabold">{formatMoney(o.totalAmount)}</span>
                <StatusBadge status={o.status} />
                {o.status === "pending" ? (
                  <Button variant="outline" size="sm" onClick={() => setTarget(o)}>Cancel order</Button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!target}
        title="Cancel this order?"
        message={`“${target?.productName}” will be cancelled. The vendor will see the updated status straight away.`}
        confirmLabel="Yes, cancel"
        busy={busy}
        onCancel={() => setTarget(null)}
        onConfirm={cancel}
      />
    </div>
  );
}
