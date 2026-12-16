"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { apiGet, apiPatch, formatDate, type AppUser } from "@/lib/api";
import { RoleBadge, UserAvatar, cardClass, inputClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";
import { cn } from "@/lib/utils";

/**
 * Shared admin user listing. `endpoint` is one of the admin Express APIs.
 * Sensitive fields (passwords/tokens) are never returned by the server
 * and never rendered here.
 */
export function AdminUsersTable({
  endpoint,
  showRoleFilter = false,
  showProductCount = false,
}: {
  endpoint: string;
  showRoleFilter?: boolean;
  showProductCount?: boolean;
}) {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [role, setRole] = useState("all");
  const [premium, setPremium] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(search.trim()), 350);
    return () => window.clearTimeout(t);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [debounced, role, premium]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (debounced) params.set("search", debounced);
    if (showRoleFilter && role !== "all") params.set("role", role);
    if (premium !== "all") params.set("premium", premium);
    try {
      const res = await apiGet<AppUser[]>(`${endpoint}?${params.toString()}`);
      setUsers(res.data);
      setTotalPages(res.pagination?.totalPages || 1);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load users");
    } finally {
      setLoading(false);
    }
  }, [endpoint, page, debounced, role, premium, showRoleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleBlocked = async (u: AppUser) => {
    setBusyId(u.id);
    try {
      await apiPatch(`/api/admin/users/${u.id}/block`, { blocked: !u.blocked });
      toast(u.blocked ? `${u.email} unblocked.` : `${u.email} blocked — they lose access to protected APIs.`);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't update this user", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className={`${cardClass} grid gap-3 p-4 sm:grid-cols-3`}>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <span className="sr-only">Search name or email</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" className={cn(inputClass, "pl-9")} />
        </label>
        {showRoleFilter ? (
          <select value={role} onChange={(e) => setRole(e.target.value)} className={inputClass} aria-label="Filter by role">
            <option value="all">All roles</option>
            <option value="user">Customers</option>
            <option value="vendor">Vendors</option>
            <option value="admin">Admins</option>
          </select>
        ) : (
          <span className="hidden sm:block" />
        )}
        <select value={premium} onChange={(e) => setPremium(e.target.value)} className={inputClass} aria-label="Filter by Premium">
          <option value="all">Premium: all</option>
          <option value="true">Premium only</option>
          <option value="false">Non-Premium only</option>
        </select>
      </div>

      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>
      ) : (
        <div className={`${cardClass} overflow-x-auto p-0`}>
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Premium</th>
                {showProductCount ? <th className="px-4 py-3">Products</th> : null}
                <th className="px-4 py-3">Registered</th>
                <th className="px-4 py-3">Access</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={showProductCount ? 6 : 5} className="px-4 py-8 text-center text-muted-foreground">Loading users…</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={showProductCount ? 6 : 5} className="px-4 py-8 text-center text-muted-foreground">No users match these filters.</td></tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="border-b border-border/60 last:border-0 hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <span className="flex items-center gap-3">
                        <UserAvatar name={u.name} image={u.image} className="h-9 w-9" />
                        <span>
                          <span className="block font-semibold">{u.name || "—"}</span>
                          <span className="block text-xs text-muted-foreground">{u.email}</span>
                          {u.blocked ? (
                            <span className="block text-xs font-semibold text-red-600 dark:text-red-400">Blocked</span>
                          ) : null}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3"><RoleBadge role={u.role} /></td>
                    <td className="px-4 py-3">
                      {u.premium ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">Premium</span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    {showProductCount ? <td className="px-4 py-3 font-semibold">{u.productCount ?? 0}</td> : null}
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <Button
                        variant={u.blocked ? "outline" : "destructive"}
                        size="sm"
                        disabled={busyId === u.id}
                        onClick={() => toggleBlocked(u)}
                      >
                        {busyId === u.id ? "Saving…" : u.blocked ? "Unblock" : "Block"}
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-sm">Page {page} of {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
