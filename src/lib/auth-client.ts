import { createAuthClient } from "better-auth/react";
import { jwtClient } from "better-auth/client/plugins";
import { API_URL, type AppUser, roleOf } from "./api";

// Better Auth runs on the Express server (see pizzahub-server/config/auth.js).
// The browser talks to it cross-origin with credentials so the session
// cookie is stored/sent correctly.
export const authClient = createAuthClient({
  baseURL: API_URL,
  fetchOptions: {
    credentials: "include",
  },
  // Enables authClient.token(): asks the server (which requires the
  // session cookie) for a short-lived JWT that API clients can send as
  // `Authorization: Bearer <token>`. The Express server verifies it
  // against the Better Auth JWKS (see middleware/verifyToken.js).
  plugins: [jwtClient()],
});

export const { signIn, signUp, signOut, useSession } = authClient;

/** Fetch a fresh JWT for the signed-in user, or null when signed out. */
export async function getJwtToken(): Promise<string | null> {
  const { data, error } = await authClient.token();
  if (error || !data?.token) return null;
  return data.token;
}

export function toAppUser(
  user: Record<string, unknown> | null | undefined
): AppUser | null {
  if (!user) return null;
  return {
    id: String(user.id ?? ""),
    name: String(user.name ?? ""),
    email: String(user.email ?? ""),
    image: (user.image as string | null | undefined) ?? null,
    emailVerified: Boolean(user.emailVerified),
    role: roleOf(user as { role?: string }),
    premium: user.premium === true,
    blocked: user.blocked === true,
    premiumExpiresAt: (user.premiumExpiresAt as string | null | undefined) ?? null,
    subscriptionStatus: (user.subscriptionStatus as string | null | undefined) ?? null,
    stripeSubscriptionId: (user.stripeSubscriptionId as string | null | undefined) ?? null,
    stripeCustomerId: (user.stripeCustomerId as string | null | undefined) ?? null,
    cancelAtPeriodEnd: user.cancelAtPeriodEnd === true,
    premiumActivatedAt: (user.premiumActivatedAt as string | null | undefined) ?? null,
    createdAt: (user.createdAt as string | null | undefined) ?? null,
  };
}
