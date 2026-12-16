"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Crown, Loader2 } from "lucide-react";
import { apiGet, apiPost, formatDate, type SubscriptionState } from "@/lib/api";
import { ConfirmDialog, EmptyState, LoadingRows, cardClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";

export default function PremiumPage() {
  const [state, setState] = useState<SubscriptionState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<SubscriptionState>("/api/stripe/subscription");
      setState(res.data);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't load Premium status", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const subscribe = async () => {
    setBusy(true);
    try {
      const res = await apiPost<{ url: string }>("/api/stripe/create-subscription-checkout", {});
      if (res.data?.url) {
        window.location.href = res.data.url;
        return;
      }
      throw new Error("Checkout didn't return a payment link");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't start checkout", "error");
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    setBusy(true);
    try {
      await apiPost("/api/stripe/cancel-subscription", { immediate: false });
      toast("Subscription will cancel at the end of the current period. Premium stays active until then.");
      setConfirmCancel(false);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't cancel subscription", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingRows rows={3} />;
  const premium = state?.premium === true;
  const transactions = state?.transactions || [];

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {premium ? (
        <div className="rounded-3xl bg-gradient-to-br from-red-900 via-red-700 to-orange-600 p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <Crown className="h-9 w-9" />
            <h2 className="text-2xl font-extrabold tracking-tight">Vendor Premium is active</h2>
          </div>
          <p className="mt-2 max-w-xl text-sm text-red-100/90">
            Unlimited active menu items, a Premium badge on your products, and featured placement on the homepage.
            {state?.premiumExpiresAt
              ? ` Current period runs until ${formatDate(state.premiumExpiresAt)}.`
              : ""}
          </p>
          <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Status: {state?.subscriptionStatus || "active"}
            {state?.cancelAtPeriodEnd ? " · Cancels at period end" : ""}
          </p>
          <div className="mt-5">
            {state?.cancelAtPeriodEnd ? (
              <p className="text-sm text-red-100/90">
                This subscription is set to cancel at period end. Premium features remain available until{" "}
                {formatDate(state.premiumExpiresAt)}.
              </p>
            ) : (
              <Button
                variant="outline"
                className="border-white/50 bg-transparent text-white hover:bg-white/10"
                onClick={() => setConfirmCancel(true)}
                disabled={busy}
              >
                Cancel subscription
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl bg-gradient-to-br from-red-900 via-red-700 to-orange-600 p-6 text-white sm:p-8">
          <div className="flex items-center gap-3">
            <Crown className="h-9 w-9" />
            <h2 className="text-2xl font-extrabold tracking-tight">Vendor Premium subscription</h2>
          </div>
          <p className="mt-2 max-w-xl text-sm text-red-100/90">
            Subscribe with Stripe Checkout to unlock unlimited menu items (free vendors are limited to 3 active items),
            the Premium badge, and featured homepage placement. Checkout opens with your account email already filled in.
          </p>
          <ul className="mt-4 space-y-1.5 text-sm text-red-50">
            <li>✓ Unlimited active menu items</li>
            <li>✓ Premium badge + featured homepage placement</li>
            <li>✓ Cancel anytime — access continues until the paid period ends</li>
            <li>✓ Activated only by verified Stripe webhook events</li>
          </ul>
          <Button onClick={subscribe} disabled={busy} className="mt-6 bg-white text-red-800 hover:bg-red-50" size="lg">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
            {busy ? "Opening Stripe…" : "Subscribe with Stripe"}
          </Button>
          <p className="mt-3 text-xs text-red-100/70">
            After paying you&apos;ll land on a confirmation page while our server receives Stripe&apos;s webhook — that webhook, not the redirect, activates Premium.
          </p>
        </div>
      )}

      <section className={`${cardClass} p-5`}>
        <h3 className="font-bold tracking-tight">Subscription payment history</h3>
        {transactions.length === 0 ? (
          <div className="mt-3">
            <EmptyState
              title="No subscription payments yet"
              message={premium ? "Your webhook-verified subscription events will appear here." : "Once you subscribe, every verified Stripe event is recorded here."}
            />
          </div>
        ) : (
          <div className="mt-3 divide-y divide-border">
            {transactions.map((p) => (
              <div key={p._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <p className="font-semibold">
                    {p.amount != null ? `$${Number(p.amount).toFixed(2)} ${(p.currency || "usd").toUpperCase()} · ` : ""}
                    {p.type || p.status || "Stripe event"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.stripeEventId ? `Event ${p.stripeEventId.slice(0, 24)}… · ` : ""}
                    {formatDate(p.verifiedAt || p.createdAt)}
                  </p>
                </div>
                <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800 dark:bg-green-950 dark:text-green-200">
                  {p.status || "processed"}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel Premium subscription?"
        message="Your subscription will cancel at the end of the current paid period. Premium features (unlimited items, badge, featured placement) stay active until then."
        confirmLabel="Yes, cancel at period end"
        busy={busy}
        onCancel={() => setConfirmCancel(false)}
        onConfirm={cancel}
      />
    </div>
  );
}
