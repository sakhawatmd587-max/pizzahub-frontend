"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ImagePlus, Loader2, Store, Trash2, UserRound } from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";
import { uploadImage } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { UserAvatar, inputClass, labelClass } from "@/components/shared";
import { useToast } from "@/components/providers";
import { cn } from "@/lib/utils";

function SignupInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "vendor">(
    searchParams.get("role") === "vendor" ? "vendor" : "user"
  );
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError("");
    setPreview(URL.createObjectURL(file));
    setImageUrl(null);
    setUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setImageUrl(uploaded.url);
      setPreview(uploaded.url);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    setPreview(null);
    setImageUrl(null);
    setUploadError("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) {
      setError("Please wait for the profile photo to finish uploading.");
      return;
    }
    setBusy(true);
    setError("");
    // `role` is sanitised on the server (only user/vendor can be created
    // this way; admin is impossible here). `premium` is server-controlled.
    const { error: err } = await signUp.email({
      name,
      email,
      password,
      image: imageUrl || undefined,
      role,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } as any);
    setBusy(false);
    if (err) {
      setError(err.message || "Could not create your account.");
      return;
    }
    toast(role === "vendor" ? "Vendor account created. Welcome!" : "Account created. Welcome!");
    router.push("/dashboard");
    router.refresh();
  };


  const google = async () => {
    // Google sign-up always creates a customer account server-side (the
    // requested role is not trusted for OAuth sign-ups). The callback must be
    // an absolute URL on the trusted frontend origin because Better Auth
    // redirects to it verbatim after the OAuth callback.
    const { error: err } = await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/dashboard`,
    });
    if (err) {
      setError(err.message || "Could not start Google sign-up.");
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 py-10">
      <div className="w-full rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold tracking-tight">Create your account</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Order as a customer, or register as a vendor to sell your dishes.
        </p>

        <Button variant="outline" className="mt-6 w-full" onClick={google}>
          <span className="font-bold">G</span> Continue with Google
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          Google sign-up creates a customer account.
        </p>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or with email <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} className="space-y-4">
          {/* Profile image */}
          <div>
            <span className={labelClass}>Profile photo <span className="font-normal text-muted-foreground">(optional)</span></span>
            <div className="flex items-center gap-3">
              <UserAvatar name={name} image={preview} className="h-16 w-16 text-base" />
              <div className="flex flex-wrap gap-2">
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                  {preview ? "Change photo" : "Upload photo"}
                </Button>
                {preview ? (
                  <Button type="button" variant="ghost" size="sm" onClick={removeImage} disabled={uploading}>
                    <Trash2 className="h-4 w-4" /> Remove
                  </Button>
                ) : null}
              </div>
            </div>
            {uploading ? <p className="mt-1 text-xs text-muted-foreground">Uploading…</p> : null}
            {uploadError ? (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">{uploadError} — you can remove it and continue without a photo.</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="name" className={labelClass}>Full name</label>
            <input id="name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Your name" autoComplete="name" />
          </div>
          <div>
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="you@example.com" autoComplete="email" />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="At least 8 characters" autoComplete="new-password" />
          </div>

          <fieldset>
            <legend className={labelClass}>I am joining as</legend>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("user")}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition",
                  role === "user" ? "border-red-600 bg-red-50 dark:bg-red-950/40" : "border-border hover:border-red-300"
                )}
              >
                <UserRound className="h-4 w-4" /> Customer
              </button>
              <button
                type="button"
                onClick={() => setRole("vendor")}
                className={cn(
                  "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition",
                  role === "vendor" ? "border-red-600 bg-red-50 dark:bg-red-950/40" : "border-border hover:border-red-300"
                )}
              >
                <Store className="h-4 w-4" /> Vendor
              </button>
            </div>
            {role === "vendor" ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Vendors can open the dashboard right away. Adding products unlocks after the one-time Premium payment.
              </p>
            ) : null}
          </fieldset>

          {error ? <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950 dark:text-red-200">{error}</p> : null}

          <Button type="submit" className="w-full bg-red-700 text-white hover:bg-red-600" disabled={busy || uploading}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Create account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-red-700 hover:underline dark:text-red-400">Log in</Link>
        </p>
      </div>
    </main>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<main className="flex flex-1 items-center justify-center p-8 text-sm text-muted-foreground">Loading…</main>}>
      <SignupInner />
    </Suspense>
  );
}
