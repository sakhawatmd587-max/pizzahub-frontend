"use client";

import { useState } from "react";
import Link from "next/link";
import { MapPin, Minus, Plus, ShoppingBag, Soup, X } from "lucide-react";
import type { Product } from "@/lib/api";
import { formatMoney } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";
import { apiPost } from "@/lib/api";
import { useRouter } from "next/navigation";
import { toAppUser, useSession } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function ProductImage({ product, className }: { product: Product; className?: string }) {
  if (product.image) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={product.image} alt={product.name} className={cn("h-full w-full object-cover", className)} loading="lazy" />;
  }
  return (
    <span className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-red-800 via-red-600 to-orange-500 text-white">
      <Soup className="h-10 w-10 opacity-90" />
      <span className="text-sm font-bold tracking-wide">{product.category}</span>
    </span>
  );
}

export function ProductCard({ product, onOrder }: { product: Product; onOrder?: (p: Product) => void }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <Link href={`/product/${product._id}`} className="relative block h-44 overflow-hidden" aria-label={`View ${product.name}`}>
        <ProductImage product={product} />
        <span className="absolute left-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
          {product.category}
        </span>
        {product.vendorPremium ? (
          <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-amber-950">
            Premium vendor
          </span>
        ) : null}
      </Link>
      <div className="p-4">
        <h3 className="truncate font-bold tracking-tight">
          <Link href={`/product/${product._id}`} className="hover:text-red-700 dark:hover:text-red-400">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{product.description}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          by <span className="font-semibold text-foreground">{product.vendorName || "Local vendor"}</span>
          {product.location ? (
            <span className="mt-0.5 flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {product.location}
            </span>
          ) : null}
        </p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-lg font-extrabold text-red-700 dark:text-red-400">{formatMoney(product.price)}</span>
          <Button size="sm" className="bg-red-700 text-white hover:bg-red-600" onClick={() => onOrder?.(product)}>
            <ShoppingBag className="h-4 w-4" /> Order
          </Button>
        </div>
      </div>
    </article>
  );
}

export function OrderModal({
  product,
  onClose,
  onOrdered,
}: {
  product: Product | null;
  onClose: () => void;
  onOrdered?: () => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const { data: session } = useSession();
  const user = toAppUser(session?.user as Record<string, unknown> | undefined);
  const router = useRouter();
  const { toast } = useToast();

  if (!product) return null;
  const total = product.price * quantity;

  const place = async () => {
    if (!user) {
      onClose();
      router.push("/login");
      return;
    }
    setBusy(true);
    try {
      await apiPost("/api/orders", { productId: product._id, quantity });
      toast("Order placed. The vendor will confirm it shortly.");
      onOrdered?.();
      onClose();
      router.push("/dashboard/orders");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not place order", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-card shadow-xl sm:rounded-3xl">
        <div className="relative h-52">
          <ProductImage product={product} />
          <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/50 p-1.5 text-white">
            <X className="h-5 w-5" />
          </button>
          <span className="absolute left-3 top-3 rounded-full bg-red-700 px-2.5 py-1 text-[11px] font-semibold text-white">
            {product.category}
          </span>
        </div>
        <div className="p-5">
          <h2 className="text-xl font-extrabold tracking-tight">{product.name}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{product.description}</p>
          <p className="mt-2 text-sm">
            Vendor: <span className="font-semibold">{product.vendorName || "Local vendor"}</span>
          </p>

          <div className="mt-5 flex items-center justify-between rounded-2xl border border-border p-3">
            <span className="text-sm font-medium">Quantity</span>
            <span className="flex items-center gap-3">
              <Button variant="outline" size="icon" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                <Minus className="h-4 w-4" />
              </Button>
              <span className="w-6 text-center font-bold">{quantity}</span>
              <Button variant="outline" size="icon" onClick={() => setQuantity((q) => Math.min(100, q + 1))} aria-label="Increase quantity">
                <Plus className="h-4 w-4" />
              </Button>
            </span>
          </div>

          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <p className="flex justify-between"><span>{formatMoney(product.price)} × {quantity}</span><span>{formatMoney(total)}</span></p>
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950 dark:text-amber-200">
              Demo payment — no real online payment is taken for food orders. Pay the vendor on delivery.
            </p>
          </div>

          <div className="mt-5 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
            <Button className="flex-1 bg-red-700 text-white hover:bg-red-600" onClick={place} disabled={busy}>
              {user ? `Place order · ${formatMoney(total)}` : "Log in to order"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
