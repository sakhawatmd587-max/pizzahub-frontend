"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ClipboardList,
  Crown,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import { apiGet, formatDate, formatMoney, type Order } from "@/lib/api";
import { EmptyState, LoadingRows, StatusBadge, cardClass } from "@/components/shared";
import { ProductImage } from "@/components/product-card";
import { Button } from "@/components/ui/button";

interface Stats {
  role: string;
  premium?: boolean;
  totalOrders?: number;
  pendingOrders?: number;
  acceptedOrders?: number;
  cancelledOrders?: number;
  completedOrders?: number;
  totalProducts?: number;
  approvedProducts?: number;
  pendingProducts?: number;
  rejectedProducts?: number;
  totalIncomingOrders?: number;
  totalUsers?: number;
  totalVendors?: number;
  totalCustomers?: number;
  totalPremiumVendors?: number;
  recentOrders?: Order[];
}

function StatCard({ icon, label, value, href }: { icon: React.ReactNode; label: string; value: number | string; href?: string }) {
  const inner = (
    <div className={`${cardClass} p-4 transition hover:border-red-300`}>
      <div className="flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-700/10 text-red-700 dark:text-red-400">{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export default function DashboardOverview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<Stats>("/api/dashboard/stats");
        setStats(res.data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load dashboard stats");
      }
    })();
  }, []);

  if (error) {
    return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>;
  }
  if (!stats) return <LoadingRows rows={3} />;

  const recent = stats.recentOrders || [];

  return (
    <div className="space-y-6">
      {stats.role === "vendor" && !stats.premium ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-red-900 to-red-600 p-5 text-white">
          <div className="flex items-center gap-3">
            <Crown className="h-8 w-8" />
            <div>
              <p className="font-extrabold">Unlock product creation with Vendor Premium</p>
              <p className="text-sm text-red-100/90">Subscription via Stripe Checkout, activated by verified webhooks. Free vendors are limited to 3 active items.</p>
            </div>
          </div>
          <Link href="/dashboard/premium">
            <Button className="bg-white text-red-800 hover:bg-red-50">Upgrade now</Button>
          </Link>
        </div>
      ) : null}

      {stats.role === "vendor" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<Package className="h-4 w-4" />} label="Total products" value={stats.totalProducts ?? 0} href="/dashboard/products" />
          <StatCard icon={<ShieldCheck className="h-4 w-4" />} label="Approved" value={stats.approvedProducts ?? 0} href="/dashboard/products" />
          <StatCard icon={<ClipboardList className="h-4 w-4" />} label="Pending approval" value={stats.pendingProducts ?? 0} href="/dashboard/products" />
          <StatCard icon={<ShoppingBag className="h-4 w-4" />} label="Incoming orders" value={stats.totalIncomingOrders ?? 0} href="/dashboard/incoming-orders" />
          <StatCard icon={<ClipboardList className="h-4 w-4" />} label="Pending orders" value={stats.pendingOrders ?? 0} href="/dashboard/incoming-orders" />
          <StatCard icon={<ShoppingBag className="h-4 w-4" />} label="Accepted orders" value={stats.acceptedOrders ?? 0} href="/dashboard/incoming-orders" />
          <StatCard icon={<ClipboardList className="h-4 w-4" />} label="Cancelled orders" value={stats.cancelledOrders ?? 0} href="/dashboard/incoming-orders" />
          <StatCard icon={<Crown className="h-4 w-4" />} label="Premium status" value={stats.premium ? "Active" : "Not active"} href="/dashboard/premium" />
        </div>
      ) : stats.role === "admin" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<Users className="h-4 w-4" />} label="Registered users" value={stats.totalUsers ?? 0} href="/dashboard/users" />
          <StatCard icon={<Store className="h-4 w-4" />} label="Vendors" value={stats.totalVendors ?? 0} href="/dashboard/vendors" />
          <StatCard icon={<Users className="h-4 w-4" />} label="Customers" value={stats.totalCustomers ?? 0} href="/dashboard/customers" />
          <StatCard icon={<Crown className="h-4 w-4" />} label="Premium vendors" value={stats.totalPremiumVendors ?? 0} href="/dashboard/payments" />
          <StatCard icon={<Package className="h-4 w-4" />} label="Total products" value={stats.totalProducts ?? 0} href="/dashboard/all-products" />
          <StatCard icon={<ShieldCheck className="h-4 w-4" />} label="Pending approvals" value={stats.pendingProducts ?? 0} href="/dashboard/approvals" />
          <StatCard icon={<ShoppingBag className="h-4 w-4" />} label="Total orders" value={stats.totalOrders ?? 0} href="/dashboard/all-orders" />
          <StatCard icon={<ClipboardList className="h-4 w-4" />} label="Pending orders" value={stats.pendingOrders ?? 0} href="/dashboard/all-orders" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard icon={<ShoppingBag className="h-4 w-4" />} label="Total orders" value={stats.totalOrders ?? 0} href="/dashboard/orders" />
          <StatCard icon={<ClipboardList className="h-4 w-4" />} label="Pending orders" value={stats.pendingOrders ?? 0} href="/dashboard/orders" />
          <StatCard icon={<ShoppingBag className="h-4 w-4" />} label="Accepted orders" value={stats.acceptedOrders ?? 0} href="/dashboard/orders" />
          <StatCard icon={<ClipboardList className="h-4 w-4" />} label="Cancelled orders" value={stats.cancelledOrders ?? 0} href="/dashboard/orders" />
        </div>
      )}

      <section className={`${cardClass} p-4 sm:p-5`}>
        <div className="flex items-center justify-between">
          <h2 className="font-bold tracking-tight">Recent orders</h2>
          <Link
            href={stats.role === "vendor" ? "/dashboard/incoming-orders" : stats.role === "admin" ? "/dashboard/all-orders" : "/dashboard/orders"}
            className="text-sm font-semibold text-red-700 hover:underline dark:text-red-400"
          >
            View all
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="No orders yet" message="Orders will appear here as soon as customers start buying." />
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Product</th>
                  <th className="py-2 pr-3">{stats.role === "customer" || stats.role === "user" ? "Vendor" : "Customer"}</th>
                  <th className="py-2 pr-3">Qty</th>
                  <th className="py-2 pr-3">Total</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((o) => (
                  <tr key={o._id} className="border-b border-border/60 last:border-0">
                    <td className="py-2.5 pr-3">
                      <span className="flex items-center gap-2.5">
                        <span className="h-9 w-9 shrink-0 overflow-hidden rounded-lg">
                          <ProductImage product={{ _id: o.productId, name: o.productName, description: "", price: o.price, category: "Fuska", image: o.productImage, vendorId: o.vendorId, status: "approved" }} />
                        </span>
                        <span className="font-medium">{o.productName}</span>
                      </span>
                    </td>
                    <td className="py-2.5 pr-3">{stats.role === "user" ? o.vendorName : o.customerName}</td>
                    <td className="py-2.5 pr-3">{o.quantity}</td>
                    <td className="py-2.5 pr-3 font-semibold">{formatMoney(o.totalAmount)}</td>
                    <td className="py-2.5 pr-3 text-muted-foreground">{formatDate(o.createdAt)}</td>
                    <td className="py-2.5"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
