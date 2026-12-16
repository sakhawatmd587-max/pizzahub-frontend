"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BadgeDollarSign,
  ClipboardList,
  Crown,
  Flame,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusCircle,
  Settings,
  ShoppingBag,
  ShieldCheck,
  Store,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { signOut, toAppUser, useSession } from "@/lib/auth-client";
import { apiGet, type AppUser } from "@/lib/api";
import { useTheme } from "@/components/providers";
import { RoleBadge, Skeleton, UserAvatar } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/navbar";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

const TITLES: Record<string, string> = {
  "/dashboard": "Overview",
  "/dashboard/orders": "My Orders",
  "/dashboard/profile": "Profile Settings",
  "/dashboard/products": "My Products",
  "/dashboard/add-product": "Add Product",
  "/dashboard/incoming-orders": "Incoming Orders",
  "/dashboard/premium": "Premium Status",
  "/dashboard/users": "All Users",
  "/dashboard/vendors": "All Vendors",
  "/dashboard/customers": "All Customers",
  "/dashboard/approvals": "Product Approvals",
  "/dashboard/all-products": "All Products",
  "/dashboard/all-orders": "All Orders",
  "/dashboard/payments": "Payment Records",
  "/dashboard/settings": "Settings",
};

function navForRole(role: string): NavItem[] {
  const commonProfile: NavItem = {
    href: "/dashboard/profile",
    label: "Profile Settings",
    icon: <UserRound className="h-4 w-4" />,
  };
  if (role === "admin") {
    return [
      { href: "/dashboard", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
      { href: "/dashboard/users", label: "All Users", icon: <Users className="h-4 w-4" /> },
      { href: "/dashboard/vendors", label: "All Vendors", icon: <Store className="h-4 w-4" /> },
      { href: "/dashboard/customers", label: "All Customers", icon: <UserRound className="h-4 w-4" /> },
      { href: "/dashboard/approvals", label: "Product Approvals", icon: <ShieldCheck className="h-4 w-4" /> },
      { href: "/dashboard/all-products", label: "All Products", icon: <Package className="h-4 w-4" /> },
      { href: "/dashboard/all-orders", label: "All Orders", icon: <ClipboardList className="h-4 w-4" /> },
      { href: "/dashboard/payments", label: "Payment Records", icon: <BadgeDollarSign className="h-4 w-4" /> },
      { href: "/dashboard/settings", label: "Settings", icon: <Settings className="h-4 w-4" /> },
      commonProfile,
    ];
  }
  if (role === "vendor") {
    return [
      { href: "/dashboard", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
      { href: "/dashboard/products", label: "My Products", icon: <Package className="h-4 w-4" /> },
      { href: "/dashboard/add-product", label: "Add Product", icon: <PlusCircle className="h-4 w-4" /> },
      { href: "/dashboard/incoming-orders", label: "Incoming Orders", icon: <ShoppingBag className="h-4 w-4" /> },
      { href: "/dashboard/premium", label: "Premium Status", icon: <Crown className="h-4 w-4" /> },
      commonProfile,
    ];
  }
  return [
    { href: "/dashboard", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { href: "/dashboard/orders", label: "My Orders", icon: <ShoppingBag className="h-4 w-4" /> },
    commonProfile,
  ];
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const sessionUser = toAppUser(session?.user as Record<string, unknown> | undefined);
  const [user, setUser] = useState<AppUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme } = useTheme();

  const loadMe = useCallback(async () => {
    try {
      const res = await apiGet<AppUser>("/api/users/me");
      setUser(res.data);
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && !sessionUser) {
      router.replace("/login");
      return;
    }
    if (sessionUser) {
      setLoadingUser(true);
      loadMe();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPending, sessionUser?.id, pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const effectiveUser = user || sessionUser;
  const role = effectiveUser?.role || "user";
  const nav = navForRole(role);
  const title = TITLES[pathname || "/dashboard"] || "Dashboard";

  const logout = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  if (isPending || (sessionUser && loadingUser && !user)) {
    return (
      <main className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-64 w-full" />
      </main>
    );
  }

  if (!sessionUser) return null;

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-4 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-800 to-orange-500 text-white">
          <Flame className="h-5 w-5" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-extrabold tracking-tight">Chotpoti &amp; Fuska</span>
          <span className="block text-[11px] capitalize text-muted-foreground">{role} dashboard</span>
        </span>
        <button className="ml-auto rounded-lg p-1.5 hover:bg-muted lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Close sidebar">
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-3 mb-3 flex items-center gap-3 rounded-2xl border border-border bg-muted/50 p-3">
        <UserAvatar name={effectiveUser?.name} image={effectiveUser?.image} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{effectiveUser?.name || "—"}</p>
          <p className="truncate text-xs text-muted-foreground">{effectiveUser?.email}</p>
          <div className="mt-1">
            <RoleBadge role={role} premium={effectiveUser?.premium} />
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
        {nav.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition",
                active
                  ? "bg-red-700 text-white shadow-sm"
                  : "text-foreground/80 hover:bg-muted hover:text-foreground"
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-3">
        <Link href="/" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium hover:bg-muted">
          <Home className="h-4 w-4" /> View marketplace
        </Link>
        <button onClick={logout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-muted/30 dark:bg-background">
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 border-r border-border bg-card lg:block">{sidebar}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 max-w-[85vw] border-r border-border bg-card shadow-xl">{sidebar}</aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open sidebar">
            <Menu className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold tracking-tight sm:text-lg">{title}</h1>
            <p className="hidden text-xs text-muted-foreground sm:block">{theme === "dark" ? "Dark" : "Light"} mode · {role} workspace</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <UserAvatar name={effectiveUser?.name} image={effectiveUser?.image} className="h-9 w-9" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
