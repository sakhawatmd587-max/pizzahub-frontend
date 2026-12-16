export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export type Role = "user" | "vendor" | "admin";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  emailVerified?: boolean;
  role: Role;
  premium: boolean;
  blocked?: boolean;
  premiumActivatedAt?: string | null;
  premiumExpiresAt?: string | null;
  subscriptionStatus?: string | null;
  stripeSubscriptionId?: string | null;
  stripeCustomerId?: string | null;
  cancelAtPeriodEnd?: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
  productCount?: number;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: "Chotpoti" | "Fuska";
  image?: string;
  vendorId: string;
  vendorName?: string;
  vendorEmail?: string;
  vendorPremium?: boolean;
  location?: string;
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
  updatedAt?: string;
}

export interface Order {
  _id: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  productId: string;
  vendorId: string;
  vendorName?: string;
  productName: string;
  productImage?: string;
  price: number;
  quantity: number;
  totalAmount: number;
  status: "pending" | "accepted" | "cancelled" | "completed";
  paymentMethod?: string;
  paymentStatus?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentRecord {
  _id: string;
  userId: string;
  email: string;
  vendorName?: string;
  stripeSessionId: string;
  stripeSubscriptionId?: string | null;
  stripeEventId?: string | null;
  stripePaymentIntentId?: string | null;
  priceId?: string;
  amount: number;
  currency?: string;
  status: string;
  type?: string;
  premiumActivated?: boolean;
  premiumActive?: boolean;
  createdAt?: string;
  verifiedAt?: string;
}

/** Shape returned by GET /api/stripe/subscription. */
export interface SubscriptionState {
  premium: boolean;
  subscriptionStatus: string | null;
  premiumExpiresAt: string | null;
  cancelAtPeriodEnd: boolean;
  stripeSubscriptionId: string | null;
  stripeCustomerId: string | null;
  transactions: PaymentRecord[];
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  message?: string;
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}




export async function apiFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<ApiEnvelope<T>> {
  const res = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init.headers || {}) },
    ...init,
  });
  const payload = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !payload?.success) {
    throw new ApiError(payload?.message || `Request failed (${res.status})`, res.status);
  }
  return payload;
}

export const apiGet = <T>(path: string) => apiFetch<T>(path);
export const apiPost = <T>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });
export const apiPatch = <T>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body ?? {}) });
export const apiDelete = <T>(path: string) => apiFetch<T>(path, { method: "DELETE" });

/** Uploads through the Express server (ImgBB key stays server-side). */

export async function uploadImage(
  file: File
): Promise<{ url: string }> {
  const formData = new FormData();

  formData.append("image", file);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });

  const result = await response.json();

  if (!response.ok || !result.success || !result.url) {
    throw new Error(
      result.message || "Image upload failed."
    );
  }

  return { url: result.url };
}


export const formatMoney = (value: number | string): string =>
  `৳${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const formatDate = (value?: string | Date | null): string =>
  value ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";

export const roleOf = (user: { role?: string } | null | undefined): Role =>
  user?.role === "vendor" || user?.role === "admin" ? user.role : "user";
