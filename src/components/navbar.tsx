"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Flame, LayoutDashboard, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { signOut, toAppUser, useSession } from "@/lib/auth-client";
import { useTheme } from "@/components/providers";
import { UserAvatar } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      className="rounded-full"
    >
      {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </Button>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const user = toAppUser(session?.user as Record<string, unknown> | undefined);
  const [open, setOpen] = useState(false);

  if (pathname?.startsWith("/dashboard")) return null;

  const handleLogout = async () => {
    await signOut();
    router.push("/");
    router.refresh();
  };

  const linkClass = (href: string) =>
    cn(
      "text-sm font-medium transition hover:text-red-700 dark:hover:text-red-400",
      pathname === href ? "text-red-700 dark:text-red-400" : "text-foreground/80"
    );

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-800 via-red-600 to-orange-500 text-white shadow">
            <Flame className="h-5 w-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-[15px] font-extrabold tracking-tight">Chotpoti &amp; Fuska</span>
            <span className="block text-[11px] font-medium text-muted-foreground">Street-food marketplace</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/" className={linkClass("/")}>Home</Link>
          <Link href="/browse" className={linkClass("/browse")}>Browse Chotpoti</Link>
          {user ? (
            <Link href="/dashboard" className={linkClass("/dashboard")}>Dashboard</Link>
          ) : null}
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {user ? (
            <>
              <span className="hidden items-center gap-2 sm:flex">
                <UserAvatar name={user.name} image={user.image} className="h-8 w-8" />
                <span className="hidden max-w-32 truncate text-sm font-medium lg:block">{user.name}</span>
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="hidden sm:inline-flex">
                <LogOut className="h-4 w-4" /> Logout
              </Button>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden sm:inline-flex">
                <Button variant="ghost" size="sm">Log in</Button>
              </Link>
              <Link href="/signup">
                <Button size="sm" className="bg-red-700 text-white hover:bg-red-600">Sign up</Button>
              </Link>
            </>
          )}
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {open ? (
        <div className="border-t border-border px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-2 text-sm font-medium">
            <Link href="/" onClick={() => setOpen(false)}>Home</Link>
            <Link href="/browse" onClick={() => setOpen(false)}>Browse Chotpoti</Link>
            {user ? (
              <>
                <Link href="/dashboard" onClick={() => setOpen(false)} className="inline-flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" /> Dashboard
                </Link>
                <button onClick={() => { setOpen(false); handleLogout(); }} className="inline-flex items-center gap-2 text-left">
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)}>Log in</Link>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}

export function Footer() {
  const pathname = usePathname();
  if (pathname?.startsWith("/dashboard")) return null;
  return (
    <footer className="border-t border-border bg-red-950 text-red-100 dark:bg-black">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 font-extrabold text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-600">
              <Flame className="h-4 w-4" />
            </span>
            Chotpoti &amp; Fuska
          </p>
          <p className="mt-3 max-w-xs text-sm text-red-200/80">
            Dhaka&apos;s tangiest street food, from neighbourhood kitchens to your doorstep. Vendors sell. We deliver the craving.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Explore</p>
          <ul className="mt-3 space-y-2 text-sm text-red-200/80">
            <li><Link href="/browse" className="hover:text-white">Browse Chotpoti</Link></li>
            <li><Link href="/browse?category=Fuska" className="hover:text-white">Fuska stalls</Link></li>
            <li><Link href="/signup?role=vendor" className="hover:text-white">Sell with us</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-white">Good to know</p>
          <ul className="mt-3 space-y-2 text-sm text-red-200/80">
            <li>Food orders use demo checkout — no card is charged.</li>
            <li>Every listing is reviewed by our team before it goes live.</li>
            <li>Vendors unlock selling with a one-time Premium activation.</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-red-200/70">
        © {new Date().getFullYear()} Chotpoti &amp; Fuska Marketplace
      </div>
    </footer>
  );
}
