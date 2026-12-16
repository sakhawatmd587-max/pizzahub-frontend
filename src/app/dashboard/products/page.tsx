"use client";
/* eslint-disable react-hooks/set-state-in-effect -- data is fetched when the view mounts or its filters change */

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiDelete, apiGet, apiPatch, formatMoney, type Product } from "@/lib/api";
import { ProductImage } from "@/components/product-card";
import { ConfirmDialog, EmptyState, LoadingRows, StatusBadge, cardClass, inputClass, labelClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";

interface FormState {
  name: string;
  description: string;
  price: string;
  category: "Chotpoti" | "Fuska";
  image: string;
  location: string;
}

const emptyForm: FormState = { name: "", description: "", price: "", category: "Chotpoti", image: "", location: "" };

export default function MyProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiGet<Product[]>("/api/products/vendor/mine");
      setProducts(res.data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load your products");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (p: Product) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description, price: String(p.price), category: p.category, image: p.image || "", location: p.location || "" });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiPatch(`/api/products/${editing._id}`, {
        name: form.name,
        description: form.description,
        price: Number(form.price),
        category: form.category,
        image: form.image,
        location: form.location,
      });
      toast("Product saved. Approved dishes that changed go back for review.");
      setEditing(null);
      await load();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save product", "error");
    } finally {
      setSaving(false);
    }
  };

  const doDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await apiDelete(`/api/products/${deleting._id}`);
      toast("Product deleted.");
      setDeleting(null);
      await load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't delete product", "error");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingRows rows={4} />;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{products.length} product{products.length === 1 ? "" : "s"} · new dishes start as pending until an admin approves them.</p>
        <Link href="/dashboard/add-product">
          <Button size="sm" className="bg-red-700 text-white hover:bg-red-600"><Plus className="h-4 w-4" /> Add product</Button>
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState title="No products yet" message="Premium vendors can list Chotpoti and Fuska here. Each dish is reviewed before it appears in the marketplace.">
          <Link href="/dashboard/add-product"><Button className="bg-red-700 text-white hover:bg-red-600">Add your first product</Button></Link>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <article key={p._id} className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
              <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl">
                <ProductImage product={p} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold tracking-tight">{p.name}</p>
                <p className="line-clamp-1 text-sm text-muted-foreground">{p.description}</p>
                <p className="mt-1 text-sm"><span className="font-semibold">{formatMoney(p.price)}</span> · {p.category}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={p.status} />
                <Button variant="outline" size="sm" onClick={() => startEdit(p)}><Pencil className="h-4 w-4" /> Edit</Button>
                <Button variant="ghost" size="sm" onClick={() => setDeleting(p)} className="text-red-700 hover:text-red-600"><Trash2 className="h-4 w-4" /></Button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card p-5 shadow-xl">
            <h2 className="text-lg font-extrabold tracking-tight">Edit product</h2>
            <p className="text-sm text-muted-foreground">“{editing.name}” is currently {editing.status}. Changes to an approved dish send it back for review.</p>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="edit-name" className={labelClass}>Product name</label>
                <input id="edit-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="edit-desc" className={labelClass}>Description</label>
                <textarea id="edit-desc" required rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={`${inputClass} h-auto py-2`} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-price" className={labelClass}>Price (৳)</label>
                  <input id="edit-price" required type="number" min="1" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="edit-cat" className={labelClass}>Category</label>
                  <select id="edit-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as FormState["category"] })} className={inputClass}>
                    <option>Chotpoti</option>
                    <option>Fuska</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="edit-location" className={labelClass}>Location (optional)</label>
                <input id="edit-location" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className={inputClass} placeholder="e.g. Dhaka" maxLength={80} />
              </div>
              <div>
                <label htmlFor="edit-image" className={labelClass}>Image URL (optional)</label>
                <input id="edit-image" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} className={inputClass} placeholder="https://…" />
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setEditing(null)}>Cancel</Button>
              <Button type="submit" className="flex-1 bg-red-700 text-white hover:bg-red-600" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
            </div>
          </form>
        </div>
      ) : null}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this product?"
        message={`“${deleting?.name}” will be removed from your stall.`}
        confirmLabel="Delete"
        busy={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
