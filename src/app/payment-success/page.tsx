"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, RotateCcw, TriangleAlert } from "lucide-react";
import { apiGet, type SubscriptionState } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";

type State = "waiting" | "activated" | "pending";

const MAX_POLLS = 12;

function SuccessInner() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const [state, setState] = useState<State>("waiting");
  const { refetch } = useSession();
  const { toast } = useToast();
  const pollRef = useRef(0);

  // Premium is activated ONLY by the Stripe webhook. This page simply
  // polls the server until the webhook has landed — the redirect and
  // session_id alone never activate anything.
  const checkStatus = useCallback(async () => {
    try {
      const res = await apiGet<SubscriptionState>("/api/stripe/subscription");
      if (res.data?.premium) {
        await refetch();
        setState("activated");
        toast("Vendor Premium subscription active.");
        return true;
      }
    } catch {
      // transient — keep polling / allow manual retry
    }
    return false;
  }, [refetch, toast]);

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const poll = async () => {
      if (cancelled) return;
      pollRef.current += 1;
      const active = await checkStatus();
      if (cancelled) return;
      if (active) return;
      if (pollRef.current >= MAX_POLLS) {
        setState("pending");
        return;
      }
      timer = window.setTimeout(poll, 2500);
    };
    poll();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [checkStatus]);

  const retryNow = async () => {
    setState("waiting");
    pollRef.current = 0;
    const active = await checkStatus();
    if (!active) setState("pending");
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14">
      <div className="w-full rounded-3xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        {state === "waiting" ? (
          <>
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-red-700 dark:text-red-400" />
            <h1 className="mt-4 text-xl font-extrabold tracking-tight">Confirming your subscription…</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Stripe is sending a signed webhook to our server, which activates Premium. This usually takes a few seconds
              {sessionId ? ` (session ${sessionId.slice(0, 18)}…)` : ""}.
            </p>
          </>
        ) : state === "activated" ? (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-green-600" />
            <h1 className="mt-4 text-xl font-extrabold tracking-tight">Premium subscription active</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              The webhook confirmed your subscription. You now have unlimited menu items, the Premium badge, and featured homepage placement — no need to log out.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Link href="/dashboard/add-product">
                <Button className="w-full bg-red-700 text-white hover:bg-red-600">Add a product</Button>
              </Link>
              <Link href="/dashboard/premium">
                <Button variant="outline" className="w-full">View Premium status</Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <TriangleAlert className="mx-auto h-12 w-12 text-amber-500" />
            <h1 className="mt-4 text-xl font-extrabold tracking-tight">Still waiting for Stripe&apos;s confirmation</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              We haven&apos;t received the activation webhook yet. If Stripe shows the subscription as paid, check again below — or verify the webhook endpoint/secret in the Stripe Dashboard. Premium is never activated from this page alone.
            </p>
            <div className="mt-6 flex flex-col gap-2">
              <Button className="w-full bg-red-700 text-white hover:bg-red-600" onClick={retryNow}>
                <RotateCcw className="h-4 w-4" /> Check again
              </Button>
              <Link href="/dashboard/premium">
                <Button variant="outline" className="w-full">Back to Premium</Button>
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<main className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">Loading…</main>}>
      <SuccessInner />
    </Suspense>
  );
}
