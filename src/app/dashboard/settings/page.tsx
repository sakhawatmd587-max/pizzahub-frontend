"use client";

import { Code2, Crown, ShieldCheck } from "lucide-react";
import { cardClass } from "@/components/shared";

export default function AdminSettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <section className={`${cardClass} p-5 sm:p-6`}>
        <h2 className="flex items-center gap-2 font-extrabold tracking-tight">
          <ShieldCheck className="h-5 w-5 text-red-700 dark:text-red-400" /> Creating the first admin account
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Admin accounts can never be created from signup or any public API. The only secure path is
          server-side bootstrap from environment variables: set{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">ADMIN_EMAIL</code> and{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">ADMIN_PASSWORD</code> (and optionally{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">ADMIN_NAME</code>) in the Express
          server&apos;s environment, then restart/redeploy the server (or run{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">npm run create-admin</code> in{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">pizzahub-server</code>). On startup the
          server creates that account if missing, promotes it to{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">&quot;admin&quot;</code>, and stores only
          the Better Auth password hash for <code className="rounded bg-muted px-1 py-0.5 text-xs">ADMIN_PASSWORD</code>.
          Remove the variables from the host (and rotate the password) once the admin exists and can log in.
          Existing user records are updated in place; the password hash is only rewritten when it differs from{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">ADMIN_PASSWORD</code>.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          The admin account is stored in the <code className="rounded bg-muted px-1 py-0.5 text-xs">user</code> collection
          of the configured database (server env <code className="rounded bg-muted px-1 py-0.5 text-xs">DB_NAME</code>,
          default <code className="rounded bg-muted px-1 py-0.5 text-xs">pizzahub</code>). Manual MongoDB role edits
          are only a break-glass fallback.
        </p>
        <div className="mt-4 overflow-x-auto rounded-xl bg-red-950 p-4 text-xs leading-relaxed text-red-100">
          <p className="flex items-center gap-2 font-semibold text-white"><Code2 className="h-4 w-4" /> server-side bootstrap</p>
          <pre className="mt-2 whitespace-pre">{`# pizzahub-server/.env (never committed, never prefixed NEXT_PUBLIC_)
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=<at-least-8-chars>
ADMIN_NAME=Administrator   # optional

npm run create-admin       # or just start/deploy the server`}</pre>
        </div>
      </section>

      <section className={`${cardClass} p-5 sm:p-6`}>
        <h2 className="flex items-center gap-2 font-extrabold tracking-tight">
          <Crown className="h-5 w-5 text-red-700 dark:text-red-400" /> Vendor Premium subscription &amp; Stripe webhooks
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>The recurring price ID lives in the server env <code className="rounded bg-muted px-1 py-0.5 text-xs">STRIPE_PREMIUM_PRICE_ID</code> (quantity fixed at 1).</li>
          <li>Checkout email is taken from the signed-in vendor&apos;s session — vendors never type it again, and sessions are only ever created for the signed-in vendor.</li>
          <li>Premium activates <strong className="text-foreground">only</strong> from signed Stripe webhook events at <code className="rounded bg-muted px-1 py-0.5 text-xs">POST /api/stripe/webhook</code> — never from the success-page redirect. Every processed event is recorded once in the <code className="rounded bg-muted px-1 py-0.5 text-xs">transactions</code> collection.</li>
          <li>Cancellation at period end and subscription expiry are handled by webhook events (<code className="rounded bg-muted px-1 py-0.5 text-xs">customer.subscription.updated/deleted</code>); reads also expire Premium automatically at period end.</li>
          <li>Configure payment receipt emails in the Stripe Dashboard (Payments settings); they go to the checkout customer email.</li>
        </ul>
      </section>

      <section className={`${cardClass} p-5 sm:p-6`}>
        <h2 className="font-extrabold tracking-tight">Environment (server-side only)</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Secrets — <code className="rounded bg-muted px-1 py-0.5 text-xs">STRIPE_SECRET_KEY</code>,{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">IMGBB_API_KEY</code>,{" "}
          <code className="rounded bg-muted px-1 py-0.5 text-xs">BETTER_AUTH_SECRET</code>, Google secrets — belong in the Express
          server&apos;s <code className="rounded bg-muted px-1 py-0.5 text-xs">.env</code>, never in the Next.js client bundle. The
          frontend only needs <code className="rounded bg-muted px-1 py-0.5 text-xs">NEXT_PUBLIC_API_URL</code> and (optionally) the
          Stripe publishable key.
        </p>
      </section>
    </div>
  );
}
