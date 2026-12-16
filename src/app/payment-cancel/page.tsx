"use client";

import Link from "next/link";
import { XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PaymentCancelPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14">
      <div className="w-full rounded-3xl border border-border bg-card p-6 text-center shadow-sm sm:p-8">
        <XCircle className="mx-auto h-12 w-12 text-red-600" />
        <h1 className="mt-4 text-xl font-extrabold tracking-tight">Checkout cancelled</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          No payment was taken and no subscription was started. You can return whenever you&apos;re ready - Premium is a cancellable subscription, not a one-time charge.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/dashboard/premium">
            <Button className="w-full bg-red-700 text-white hover:bg-red-600">Back to Premium</Button>
          </Link>
          <Link href="/browse">
            <Button variant="outline" className="w-full">Browse dishes</Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
