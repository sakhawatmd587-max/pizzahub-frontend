"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MapPin, Minus, Plus, RotateCcw, ShoppingBag, Soup } from "lucide-react";
import { apiGet, apiPost, formatMoney } from "@/lib/api";
import { toAppUser, useSession } from "@/lib/auth-client";
import { useToast } from "@/components/providers";
import { ProductImage } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { EmptyState, Skeleton } from "@/components/shared";

// Receives the already-resolved product id (see page.jsx) — no use(),
// no params Promise handling needed on the client.
export default function ProductInner({ id }) {
  const router = useRouter();
  const { toast } = useToast();
  const { data: session } = useSession();
  const user = toAppUser(session?.user);

  const [product, setProduct] = useState(null);
  const [loadedId, setLoadedId] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiGet(`/api/products/${id}`);
        if (cancelled) return;
        setProduct(res.data);
        setNotFound(false);
        setError("");
        setQuantity(1);
        setLoadedId(id);
      } catch (e) {
        if (cancelled) return;
        if (e?.status === 404) {
          setProduct(null);
          setNotFound(true);
          setError("");
        } else {
          setError(e instanceof Error ? e.message : "Couldn't load this product");
        }
        setLoadedId(id);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const placeOrder = async () => {
    if (!product) return;
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/product/${product._id}`)}`);
      return;
    }
    setBusy(true);
    try {
      // Price/total are always recomputed on the Express server from the
      // stored product — only the id and quantity are sent.
      await apiPost("/api/orders", { productId: product._id, quantity });
      toast("Order placed. The vendor will confirm it shortly.");
      router.push("/dashboard/orders");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not place order", "error");
    } finally {
      setBusy(false);
    }
  };

  const isLoading = loadedId !== id;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <Link
        href="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:underline dark:text-red-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Browse Chotpoti
      </Link>

      {isLoading ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <Skeleton className="h-80 w-full" />
          <div className="space-y-3">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      ) : notFound ? (
        <div className="mt-6">
          <EmptyState
            title="This dish isn't available"
            message="It may have been removed, or it hasn't been approved by an admin yet. Only approved dishes can be ordered."
          >
            <Soup className="h-6 w-6 text-muted-foreground" />
          </EmptyState>
        </div>
      ) : error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          <p>{error}</p>
          <Button size="sm" variant="outline" className="mt-3" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCcw className="h-4 w-4" /> Try again
          </Button>
        </div>
      ) : product ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="relative h-72 overflow-hidden rounded-3xl border border-border shadow-sm md:h-full md:min-h-96">
            <ProductImage product={product} />
            <span className="absolute left-4 top-4 rounded-full bg-red-700 px-3 py-1 text-xs font-semibold text-white">
              {product.category}
            </span>
          </div>

          <div>
            <h1 className="text-3xl font-black tracking-tight">{product.name}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              by <span className="font-semibold text-foreground">{product.vendorName || "Local vendor"}</span>
              {product.location ? (
                <span className="mt-1 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {product.location}
                </span>
              ) : null}
            </p>
            <p className="mt-4 leading-relaxed text-foreground/85">{product.description}</p>

            <p className="mt-5 text-3xl font-extrabold text-red-700 dark:text-red-400">
              {formatMoney(product.price)}
            </p>

            <div className="mt-5 flex items-center justify-between rounded-2xl border border-border bg-card p-3">
              <span className="text-sm font-medium">Quantity</span>
              <span className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-6 text-center font-bold">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity((q) => Math.min(100, q + 1))}
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </span>
            </div>

            <p className="mt-3 flex justify-between text-sm text-muted-foreground">
              <span>
                {formatMoney(product.price)} × {quantity}
              </span>
              <span className="font-semibold text-foreground">{formatMoney(product.price * quantity)}</span>
            </p>
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Demo payment — no real online payment is taken for food orders. Pay the vendor on delivery.
            </p>

            <Button
              size="lg"
              className="mt-5 w-full bg-red-700 text-white hover:bg-red-600"
              onClick={placeOrder}
              disabled={busy}
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingBag className="h-4 w-4" />}
              {user ? `Place order · ${formatMoney(product.price * quantity)}` : "Log in to order"}
            </Button>
          </div>
        </div>
      ) : null}
    </main>
  );
}
