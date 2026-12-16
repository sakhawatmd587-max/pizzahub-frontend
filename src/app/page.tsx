"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Flame, ShieldCheck, ShoppingBag, Soup, Store, UtensilsCrossed } from "lucide-react";
import { apiGet, type Product } from "@/lib/api";
import { ProductCard, OrderModal } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/shared";

export default function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Product | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await apiGet<Product[]>("/api/products?limit=8&sort=featured");
        if (!cancelled) setFeatured(res.data);
      } catch {
        if (!cancelled) setError("We couldn't load the menu right now. The browse page will retry.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-red-950 via-red-800 to-orange-600 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-orange-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-16 bottom-0 h-72 w-72 rounded-full bg-red-400/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
              <Flame className="h-3.5 w-3.5" /> Dhaka street food, made fresh
            </p>
            <h1 className="mt-5 max-w-xl text-4xl font-black leading-[1.05] tracking-tight sm:text-6xl">
              Chotpoti &amp; Fuska, the way the corner stall makes it.
            </h1>
            <p className="mt-4 max-w-lg text-base text-red-100/90 sm:text-lg">
              Tangy, spicy, crunchy — order from reviewed local vendors and taste the bazaar without the queue.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/browse">
                <Button size="lg" className="bg-white text-red-800 hover:bg-red-50">
                  Browse Chotpoti <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/browse">
                <Button size="lg" variant="outline" className="border-white/50 bg-transparent text-white hover:bg-white/10">
                  <ShoppingBag className="h-4 w-4" /> Order now
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-red-100/80">Demo checkout for food orders — no card charged. Vendors confirm every order.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 self-center">
            <div className="rounded-3xl bg-white/10 p-5 backdrop-blur">
              <Soup className="h-8 w-8" />
              <p className="mt-3 font-extrabold">Chotpoti</p>
              <p className="text-sm text-red-100/85">Warm chickpeas, tamarind tang, a proper chilli hit.</p>
              <Link href="/browse?category=Chotpoti" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
                See dishes <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="mt-8 rounded-3xl bg-white/10 p-5 backdrop-blur">
              <UtensilsCrossed className="h-8 w-8" />
              <p className="mt-3 font-extrabold">Fuska</p>
              <p className="text-sm text-red-100/85">Crisp shells, spiced filling, tok-jhal on top.</p>
              <Link href="/browse?category=Fuska" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold underline underline-offset-4">
                See dishes <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-7xl gap-4 px-4 py-6 sm:grid-cols-3 sm:px-6">
          <p className="flex items-start gap-3 text-sm">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
            <span><strong>Reviewed listings.</strong> Nothing goes live until an admin approves it.</span>
          </p>
          <p className="flex items-start gap-3 text-sm">
            <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
            <span><strong>Real vendors.</strong> Premium sellers, accountable order by order.</span>
          </p>
          <p className="flex items-start gap-3 text-sm">
            <Store className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
            <span><strong>Sell your plate.</strong> One-time Premium unlocks your stall.</span>
          </p>
        </div>
      </section>

      {/* Featured */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Fresh from the stalls</h2>
            <p className="mt-1 text-sm text-muted-foreground">Approved dishes, newest first — exactly what&apos;s cooking now.</p>
          </div>
          <Link href="/browse" className="inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:underline dark:text-red-400">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-72" />
            ))}
          </div>
        ) : error ? (
          <p className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>
        ) : featured.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-border px-6 py-12 text-center">
            <Soup className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 font-semibold">No dishes are live yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Vendors are getting approved. Check the browse page soon, or become the first seller in your neighbourhood.
            </p>
            <Link href="/signup?role=vendor" className="mt-4 inline-block">
              <Button className="bg-red-700 text-white hover:bg-red-600">Start selling</Button>
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((p) => (
              <ProductCard key={p._id} product={p} onOrder={setSelected} />
            ))}
          </div>
        )}
      </section>

      {/* Vendor CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-red-900 via-red-700 to-orange-600 px-6 py-10 text-white sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Run a stall? Put it on the map.</h2>
              <p className="mt-2 text-sm text-red-100/90 sm:text-base">
                Register as a vendor, activate Premium once, and list your Chotpoti and Fuska. Our team reviews every dish before it reaches customers.
              </p>
            </div>
            <Link href="/signup?role=vendor">
              <Button size="lg" className="bg-white text-red-800 hover:bg-red-50">Become a vendor</Button>
            </Link>
          </div>
        </div>
      </section>

      <OrderModal product={selected} onClose={() => setSelected(null)} />
    </main>
  );
}
