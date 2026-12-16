"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2 } from "lucide-react";
import { apiGet, apiPatch, uploadImage, type AppUser } from "@/lib/api";
import { RoleBadge, UserAvatar, cardClass, inputClass, labelClass } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/providers";
import { useSession } from "@/lib/auth-client";

export default function ProfilePage() {
  const [user, setUser] = useState<AppUser | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { refetch } = useSession();

  useEffect(() => {
    (async () => {
      try {
        const res = await apiGet<AppUser>("/api/users/me");
        setUser(res.data);
        setName(res.data.name || "");
        setImage(res.data.image || null);
        setPreview(res.data.image || null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Couldn't load your profile");
      }
    })();
  }, []);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setImage(uploaded.url);
      setPreview(uploaded.url);
      toast("Photo uploaded. Save to keep it.");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Image upload failed", "error");
      setPreview(image);
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setSaving(true);
    try {
      const res = await apiPatch<AppUser>("/api/users/me/profile", { name, image });
      setUser(res.data);
      await refetch();
      toast("Profile saved.");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save profile", "error");
    } finally {
      setSaving(false);
    }
  };

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">{error}</p>;
  if (!user) return <p className="text-sm text-muted-foreground">Loading profile…</p>;

  return (
    <form onSubmit={save} className={`${cardClass} mx-auto max-w-2xl space-y-5 p-5 sm:p-6`}>
      <div className="flex items-center gap-4">
        <UserAvatar name={user.name} image={preview} className="h-20 w-20 text-xl" />
        <div>
          <p className="font-extrabold tracking-tight">{user.name}</p>
          <p className="text-sm text-muted-foreground">{user.email}</p>
          <div className="mt-1.5"><RoleBadge role={user.role} premium={user.premium} /></div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <div className="mt-2 flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={uploading}>
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
              {preview ? "Change photo" : "Upload photo"}
            </Button>
            {preview ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => { setPreview(null); setImage(null); }} disabled={uploading}>
                <Trash2 className="h-4 w-4" /> Remove
              </Button>
            ) : null}
          </div>
          {uploading ? <p className="mt-1 text-xs text-muted-foreground">Uploading via ImgBB (through our server)…</p> : null}
        </div>
      </div>

      <div>
        <label htmlFor="profile-name" className={labelClass}>Display name</label>
        <input id="profile-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="profile-email" className={labelClass}>Email</label>
        <input id="profile-email" disabled value={user.email} className={`${inputClass} opacity-60`} />
        <p className="mt-1 text-xs text-muted-foreground">Email comes from your sign-in account and can&apos;t be changed here.</p>
      </div>

      <div className="rounded-xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground">
        Role (<strong className="text-foreground">{user.role}</strong>) and Premium status
        (<strong className="text-foreground">{user.premium ? "active" : "not active"}</strong>) are managed by the server and can&apos;t be changed from this form.
      </div>

      <Button type="submit" className="bg-red-700 text-white hover:bg-red-600" disabled={saving || uploading}>
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save profile
      </Button>
    </form>
  );
}
