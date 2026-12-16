"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { apiGet, apiPatch, formatDate, formatMoney, type Order } from "@/lib/api";
import { ProductImage } from "@/components/product-card";
import { ConfirmDialog, EmptyState, LoadingRows, StatusBadge, cardClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";
import { cn } from "@/lib/utils";

const FILTERS = ["all", "pending", "accepted", "completed", "cancelled"] as const;

export default function IncomingOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [target, setTarget] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<Order[]>("/api/orders/vendor/incoming");
      setOrders(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load incoming orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (order: Order, action: "accept" | "complete" | "cancel") => {
    try {
      await apiPatch(`/api/orders/${order._id}/${action}`, {});
      toast(
        action === "accept" ? "Order accepted. The customer can see it now." :
        action === "complete" ? "Order marked completed." : "Order cancelled."
      );
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update this order", "error");
    }
  };

  const doCancel = async () => {
    if (!target) return;
    setBusy(true);
    await act(target, "cancel");
    setBusy(false);
    setTarget(null);
  };

  const visible = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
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
      </div>

      {visible.length === 0 ? (
        <EmptyState title="No orders here yet" message="When customers order your dishes, they'll land in this inbox with their details." />
      ) : (
        <div className="space-y-3">
          {visible.map((o) => (
            <article key={o._id} className={`${cardClass} flex flex-col gap-3 p-4 lg:flex-row lg:items-center`}>
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                  <ProductImage product={{ _id: o.productId, name: o.productName, description: "", price: o.price, category: "Fuska", image: o.productImage, vendorId: o.vendorId, status: "approved" }} />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold tracking-tight">{o.productName}</p>
                  <p className="text-sm text-muted-foreground">
                    {o.customerName || "Customer"} · {o.customerEmail || ""}
                  </p>
                  <p className="text-xs text-muted-foreground">Qty {o.quantity} · {formatDate(o.createdAt)}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                <StatusBadge status={o.status} />
                <span className="font-extrabold">{formatMoney(o.totalAmount)}</span>
                {o.status === "pending" ? (
                  <>
                    <Button size="sm" className="bg-green-700 text-white hover:bg-green-600" onClick={() => act(o, "accept")}>Accept</Button>
                    <Button size="sm" variant="outline" onClick={() => setTarget(o)}>Cancel</Button>
                  </>
                ) : null}
                {o.status === "accepted" ? (
                  <>
                    <Button size="sm" className="bg-red-700 text-white hover:bg-red-600" onClick={() => act(o, "complete")}>Mark completed</Button>
                    <Button size="sm" variant="outline" onClick={() => setTarget(o)}>Cancel</Button>
                  </>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!target}
        title="Cancel this order?"
        message="The customer will see the cancellation in their order history immediately."
        confirmLabel="Yes, cancel order"
        busy={busy}
        onCancel={() => setTarget(null)}
        onConfirm={doCancel}
      />
    </div>
  );
}
