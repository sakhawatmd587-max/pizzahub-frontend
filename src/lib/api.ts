export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

export type Role = "user" | "vendor" | "admin";

/**
 * Only allow same-origin relative redirect targets (prevents open redirects
 * such as //evil.example.com). Returns null for anything unsafe.
 */
export function safeNextPath(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  // Must be a relative path, never protocol-relative (//host) or /\\host.
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  // Backslashes and control characters can be normalised into "//" by
  // browsers/URL parsers, so reject them outright.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;
  try {
    // Resolve against a throwaway origin and require it to stay same-origin.
    const parsed = new URL(value, "https://pizzahub.invalid");
    if (parsed.origin !== "https://pizzahub.invalid") return null;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return null;
  }
}

/**
 * Every authenticated role lands on the shared /dashboard route, whose
 * layout reads the server-trusted role and renders the matching workspace
 * (customer overview/orders, vendor overview/products/orders/premium, or
 * the admin overview/users/vendors/approvals/orders/payments).
 */
const ROLE_HOME: Record<Role, string> = {
  user: "/dashboard",
  vendor: "/dashboard",
  admin: "/dashboard",
};

export function dashboardPathForRole(role: Role): string {
  return ROLE_HOME[role] || "/dashboard";
}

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
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers,
  });
  const payload = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed (${res.status})`,
      res.status
    );
  }
  return payload;
}

export const apiGet = <T>(path: string) => apiFetch<T>(path);
export const apiPost = <T>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: "POST", body: JSON.stringify(body ?? {}) });
export const apiPatch = <T>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body ?? {}) });
export const apiDelete = <T>(path: string) => apiFetch<T>(path, { method: "DELETE" });

/**
 * Uploads through the Express server's ImgBB endpoint (key stays server-side).
 * The server responds { success, data: { url, displayUrl, thumbUrl } }.
 */
export async function uploadImage(file: File): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`${API_URL}/api/upload/image`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const result = await response.json().catch(() => null);
  const url = result?.data?.url || result?.url;

  if (!response.ok || !result?.success || !url) {
    throw new Error(result?.message || "Image upload failed.");
  }

  return { url };
}


export const formatMoney = (value: number | string): string =>
  `৳${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export const formatDate = (value?: string | Date | null): string =>
  value ? new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—";

export const roleOf = (user: { role?: string } | null | undefined): Role =>
  user?.role === "vendor" || user?.role === "admin" ? user.role : "user";
