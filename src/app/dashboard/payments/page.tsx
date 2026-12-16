"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { apiGet, formatDate, type PaymentRecord } from "@/lib/api";
import { EmptyState, LoadingRows, StatusBadge, cardClass, inputClass } from "@/components/shared";
import { cn } from "@/lib/utils";

export default function PaymentRecordsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (debounced) params.set("search", debounced);
    try {
      const res = await apiGet<PaymentRecord[]>(`/api/stripe/payments?${params.toString()}`);
      setPayments(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load payment records");
    } finally {
      setLoading(false);
    }
  }, [debounced]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-muted/70 px-4 py-3 text-sm text-muted-foreground">
        Vendor Premium payments, verified server-side with Stripe (no webhooks). Records are read-only here — Premium can only be activated by a verified payment, never manually from this page.
      </p>
      <label className="relative block sm:w-80">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <span className="sr-only">Search payments</span>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search vendor, email, session…" className={cn(inputClass, "pl-9")} />
      </label>

      {loading ? (
        <LoadingRows rows={4} />
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>
      ) : payments.length === 0 ? (
        <EmptyState title="No payment records" message="Verified Premium payments will appear here with their Stripe references." />
      ) : (
        <div className={`${cardClass} overflow-x-auto p-0`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Vendor</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Stripe reference</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Premium</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p._id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                  <td className="px-4 py-3">
                    <span className="block font-semibold">{p.vendorName || "—"}</span>
                    <span className="block text-xs text-muted-foreground">{p.email}</span>
                  </td>
                  <td className="px-4 py-3 font-semibold">${Number(p.amount).toFixed(2)} {(p.currency || "usd").toUpperCase()}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <span className="block">Session: {p.stripeSessionId}</span>
                    {p.stripePaymentIntentId ? <span className="block">Intent: {p.stripePaymentIntentId}</span> : null}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-4 py-3">{p.premiumActive ? "Active" : p.premiumActivated ? "Activated" : "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDate(p.verifiedAt || p.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
