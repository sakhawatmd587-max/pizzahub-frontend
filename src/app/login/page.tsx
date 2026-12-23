"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Flame, Loader2 } from "lucide-react";
import { signIn } from "@/lib/auth-client";
import { dashboardPathForRole, safeNextPath, type Role } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { inputClass, labelClass } from "@/components/shared";

function LoginInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // Only same-origin relative paths are accepted (?next=//evil.com is rejected).
  const next = safeNextPath(searchParams.get("next")) ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data, error: err } = await signIn.email({ email, password });
    if (err) {
      setBusy(false);
      setError(err.message || "Could not log in. Check your email and password.");
      return;
    }
    // Redirect using the role stored in MongoDB (surfaced in the Better Auth
    // session user) — never a client-supplied role. Every role's home is the
    // shared /dashboard, whose layout renders the matching workspace.
    const role = (data?.user as { role?: string } | undefined)?.role as Role | undefined;
    const destination = safeNextPath(searchParams.get("next")) ?? dashboardPathForRole(role || "user");
    router.push(destination);
    router.refresh();
    setBusy(false);
  };

  const google = async () => {
    setError("");
    const { error: err } = await signIn.social({
      provider: "google",
      // Better Auth redirects to this value verbatim after the OAuth
      // callback, so it must be an absolute URL on the trusted frontend
      // origin (a relative "/dashboard" would resolve against the API
      // origin). `next` is already restricted to a safe relative path.
      callbackURL: `${window.location.origin}${next}`,
    });
    if (err) {
      setError(err.message || "Could not start Google sign-in.");
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-red-800 to-orange-500 text-white">
          <Flame className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Log in to order, sell, or manage the stall.</p>

        <Button variant="outline" className="mt-6 w-full" onClick={google}>
          <span className="font-bold">G</span> Continue with Google
        </Button>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" autoComplete="email" />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="Your password" autoComplete="current-password" />
          </div>
          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p> : null}
          <Button type="submit" className="w-full bg-red-700 text-white hover:bg-red-600" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Log in
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          New here?{" "}
          <Link href="/signup" className="font-semibold text-red-700 hover:underline dark:text-red-400">Create an account</Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">Loading…</main>}>
      <LoginInner />
    </Suspense>
  );
}
