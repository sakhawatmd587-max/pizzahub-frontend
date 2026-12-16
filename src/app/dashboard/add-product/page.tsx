"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Crown, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { apiGet, apiPost, uploadImage, type AppUser, type Product } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { LoadingRows, cardClass, inputClass, labelClass } from "@/components/shared";
import { useToast } from "@/components/providers";

export default function AddProductPage() {
  const router = useRouter();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [me, setMe] = useState<AppUser | null>(null);
  const [activeCount, setActiveCount] = useState(0);
  const [loadingMe, setLoadingMe] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState<"Chotpoti" | "Fuska">("Chotpoti");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<AppUser>("/api/users/me");
        setMe(res.data);
        try {
          const mine = await apiGet<Product[]>("/api/products/vendor/mine");
          setActiveCount(
            mine.data.filter((p) => p.status === "pending" || p.status === "approved").length
          );
        } catch {
          setActiveCount(0);
        }
      } catch {
        setMe(null);
      } finally {
        setLoadingMe(false);
      }
    })();
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError("");
    setPreview(URL.createObjectURL(file));
    setImageUrl("");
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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setBusy(true);
    try {
      await apiPost("/api/products", {
        name,
        description,
        price: Number(price),
        category,
        location,
        image: imageUrl,
      });
      toast("Product submitted for review. It goes live once an admin approves it.");
      router.push("/dashboard/products");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't add this product", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loadingMe) return <LoadingRows rows={3} />;

  if (!me?.premium && activeCount >= 3) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl bg-gradient-to-br from-red-900 via-red-700 to-orange-600 p-6 text-white sm:p-8">
        <Crown className="h-10 w-10" />
        <h2 className="mt-4 text-2xl font-extrabold tracking-tight">You&apos;ve reached the free limit of 3 active items</h2>
        <p className="mt-2 text-sm text-red-100/90">
          Free vendors can publish at most 3 active menu items. Subscribe to Premium for unlimited items, the Premium badge, and featured homepage placement.
          The server enforces this limit — it can&apos;t be skipped from the browser.
        </p>
        <Link href="/dashboard/premium" className="mt-6 inline-block">
          <Button className="bg-white text-red-800 hover:bg-red-50">Go to Premium subscription</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={`${cardClass} mx-auto max-w-2xl space-y-4 p-5 sm:p-6`}>
      <div>
        <h2 className="text-lg font-extrabold tracking-tight">Add a dish</h2>
        <p className="text-sm text-muted-foreground">New dishes start as <strong>pending</strong> and appear in the marketplace only after admin approval.</p>
        {!me?.premium ? (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
            Free plan: {activeCount} of 3 active items used.{" "}
            <Link href="/dashboard/premium" className="font-semibold underline underline-offset-2">
              Upgrade to Premium
            </Link>{" "}
            for unlimited items.
          </p>
        ) : null}
      </div>

      <div>
        <label htmlFor="p-name" className={labelClass}>Product name</label>
        <input id="p-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="e.g. Spicy Tok Chotpoti" />
      </div>
      <div>
        <label htmlFor="p-desc" className={labelClass}>Description</label>
        <textarea id="p-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={`${inputClass} h-auto py-2`} placeholder="What's in it, spice level, serving size…" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="p-price" className={labelClass}>Price (৳)</label>
          <input id="p-price" required type="number" min="1" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} placeholder="80" />
        </div>
        <div>
          <label htmlFor="p-cat" className={labelClass}>Category</label>
          <select id="p-cat" value={category} onChange={(e) => setCategory(e.target.value as "Chotpoti" | "Fuska")} className={inputClass}>
            <option>Chotpoti</option>
            <option>Fuska</option>
          </select>
        </div>
      </div>
      <div>
        <label htmlFor="p-location" className={labelClass}>Location <span className="font-normal text-muted-foreground">(optional — used by the location filter; e.g. Dhaka, Chattogram)</span></label>
        <input id="p-location" value={location} onChange={(e) => setLocation(e.target.value)} className={inputClass} placeholder="Where is this sold?" maxLength={80} />
      </div>

      <div>
        <span className={labelClass}>Product image <span className="font-normal text-muted-foreground">(optional — uploaded via ImgBB)</span></span>
        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
            {preview ? "Change image" : "Upload image"}
          </Button>
          {preview ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => { setPreview(null); setImageUrl(""); setUploadError(""); }} disabled={uploading}>
              <Trash2 className="h-4 w-4" /> Remove
            </Button>
          ) : null}
        </div>
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Product preview" className="mt-3 h-40 w-full rounded-2xl object-cover" />
        ) : null}
        {uploading ? <p className="mt-1 text-xs text-muted-foreground">Uploading…</p> : null}
        {uploadError ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{uploadError}</p> : null}
        <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className={`${inputClass} mt-3`} placeholder="…or paste an image URL" aria-label="Product image URL" />
      </div>

      <Button type="submit" className="w-full bg-red-700 text-white hover:bg-red-600" disabled={busy || uploading}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Submit for approval
      </Button>
    </form>
  );
}
