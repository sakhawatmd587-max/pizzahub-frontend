# PizzaHub — Chotpoti & Fuska Marketplace

A food marketplace where customers browse and order Chotpoti and Fuska from
local vendors. Vendors publish menu items (free plan: up to 3 active items;
Premium subscription: unlimited, with a Premium badge and featured homepage
placement). Every item is reviewed by an admin before it becomes public.
Food orders use demo checkout (no card is charged); Stripe is used **only**
for the Vendor Premium subscription.

- **Client:** Next.js 16 (App Router, React 19, TypeScript, Tailwind v4) — frontend only, no Next.js API routes.
- **Server:** Express 5 in `../pizzahub-server` — all APIs, including Better Auth and Stripe webhooks.
- **Database:** MongoDB (single shared connection; Better Auth adapter + app collections).
- **Auth:** Better Auth (email/password + Google, session cookies primary; short-lived JWTs via `GET /api/auth/token` also accepted).
- **Payments:** Stripe subscription Checkout + signed webhooks (Premium activation happens only from verified webhook events).
- **Images:** ImgBB, uploaded server-side from Express (key stays on the server).

## Running locally

```bash
# terminal 1 — API server
cd ../pizzahub-server
cp .env.example .env        # fill in values (see Environment)
npm install
npm run dev                 # http://localhost:5000

# terminal 2 — web client
cd ../pizzahub-client
cp .env.example .env.local  # NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:3000
```

Scripts: `npm run dev` · `npm run build` · `npm run lint` (client);
`npm start` / `npm run dev` / `npm run create-admin` (server).

## Environment variables

Client (`.env.local`, public values only):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the Express server, e.g. `http://localhost:5000` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe publishable key (optional) |

Server (`../pizzahub-server/.env`, secrets never leave the server): `PORT`,
`MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` (public https URL of the
Express API; drives the Google OAuth redirect URI and JWT issuer/audience),
`FRONTEND_URL`, `CLIENT_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`STRIPE_SECRET_KEY`, `STRIPE_PREMIUM_PRICE_ID` (your recurring price;
`STRIPE_PRICE_ID` accepted as an alias), `STRIPE_WEBHOOK_SECRET`,
`IMGBB_API_KEY`, and the optional first-admin bootstrap pair `ADMIN_EMAIL` /
`ADMIN_PASSWORD` (see `../pizzahub-server/.env.example`).

Roles: `user` (customer), `vendor`, `admin`. Admins can never self-register
from signup or any public API. Create/promote the admin securely from the
server-only environment:

```bash
# in ../pizzahub-server/.env (never in the client, never committed)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=<at-least-8-chars>
# optional: ADMIN_NAME=Administrator

cd ../pizzahub-server && npm run create-admin   # or just start/deploy the server
```

On startup (or via `npm run create-admin`) the server creates the account if
missing, sets `role: "admin"`, and stores only a Better Auth password hash of
`ADMIN_PASSWORD`. Remove `ADMIN_PASSWORD` from the host after the first
successful login and rotate it as needed. Google sign-up always creates a
customer account; existing vendors can link Google by signing in with the
same email.

## Advanced Search & Sorting (public Browse Menu)

The Browse page (`/browse`) is powered entirely by backend query parameters —
the server filters, sorts and paginates in MongoDB; the frontend never
filters locally.

### `GET /api/products`

Returns **approved, active items only** (`status: "approved"` and
`available != false`), newest first by default.

| Parameter | Values | Notes |
| --- | --- | --- |
| `search` | any text (max 100 chars) | Case-insensitive **literal** match on `name` or `description`. Regex metacharacters are escaped, so searching `(oven)` or `[` is safe. |
| `category` | `Chotpoti` \| `Fuska` \| `all` | Omit or `all` = no category filter. Anything else → `400`. |
| `location` | exact location string | Case-insensitive exact match (e.g. `Dhaka`). Populated from `GET /api/products/locations`. |
| `minPrice` / `maxPrice` | numbers ≥ 0 | Inclusive price range in ৳. Non-numeric, negative, or `minPrice > maxPrice` → `400`. |
| `sort` | `newest` (default) \| `featured` \| `price-asc` \| `price-desc` | `price-asc` = Low → High, `price-desc` = High → Low. Unknown value → `400`. |
| `page` | positive integer (default 1) | `0` or non-numeric → `400`. |
| `limit` | positive integer (default 12, capped at 60) | |

All filters **combine** (AND). Examples:

```bash
# Token fuska in Dhaka, cheapest first
GET /api/products?search=tok&category=Fuska&location=Dhaka&sort=price-asc

# Everything between ৳45–৳60, price high to low
GET /api/products?minPrice=45&maxPrice=60&sort=price-desc&page=2&limit=12
```

Response (standard envelope):

```json
{
  "success": true,
  "data": [ { "_id": "…", "name": "Tok Fuska", "price": 60, "category": "Fuska", "location": "Dhaka" } ],
  "pagination": { "page": 1, "limit": 12, "total": 1, "totalPages": 1 }
}
```

No matches return `200` with `data: []` and `total: 0` (the UI shows an empty
state). Invalid parameters return `400` with a message, e.g.
`{ "success": false, "message": "Invalid sort value. Use one of: …" }`.

### `GET /api/products/locations`

Distinct, A→Z-sorted locations of approved+active items (used to populate the
location dropdown): `{ "success": true, "data": ["Chattogram", "Dhaka"] }`.

### Implementation notes

- Queries run against compound indexes: `{ status, category, createdAt }`,
  `{ status, location, price }`, `{ status, price, createdAt }`.
- Pending/rejected/inactive items can never leak into results, including via
  search terms that match them.
- The legacy `GET /api/menu` accepts the same `search` / `category` /
  `location` / `sort=price-asc|price-desc` parameters.
- Vendors set `location` when creating/editing an item (dashboard → Add/Edit
  product); older items without a location simply don't appear under a
  location filter.

## Other API endpoints (summary)

Auth is Better Auth on Express at `/api/auth/*` (sessions; `GET /api/auth/token`
mints a 15-minute JWT for `Authorization: Bearer …` calls). Protected routes
return `401` unauthenticated and `403` for wrong role/blocked users; role and
Premium status are always read from MongoDB server-side.

- Products: `GET /api/products`, `GET /api/products/locations`, `GET /api/products/:id`,
  `POST /api/products` (vendor; free-plan 3-active-item cap), `PATCH/DELETE /api/products/:id` (owner/admin),
  `GET /api/products/vendor/mine`, admin: `GET /api/products/admin/all|pending`, `PATCH /api/products/:id/status`
- Orders: `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/vendor/incoming`,
  `PATCH /api/orders/:id/cancel|accept|complete`, `GET /api/orders/admin/all`
- Stripe: `POST /api/stripe/create-subscription-checkout`, `POST /api/stripe/webhook`
  (signature-verified; sole Premium activator; events recorded once in `transactions`),
  `GET /api/stripe/subscription`, `POST /api/stripe/cancel-subscription`, `GET /api/stripe/payments` (admin)
- Media/users/admin: `POST /api/upload/image` (ImgBB, rate-limited),
  `GET/PATCH /api/users/me(/profile)`, `GET /api/admin/users|vendors|customers|stats`,
  `PATCH /api/admin/users/:id/block`, legacy `/api/menu*`

See `../PROJECT_CONTEXT.md` for the full architecture, collections and flows.

## Stripe Premium (test mode)

1. Stripe Dashboard (test mode) → create a product with a **recurring** price → set `STRIPE_PREMIUM_PRICE_ID`.
2. Developers → Webhooks → endpoint `https://<your-server>/api/stripe/webhook` with events
   `checkout.session.completed`, `customer.subscription.created|updated|deleted`, `invoice.paid`, `invoice.payment_failed` → set the signing secret as `STRIPE_WEBHOOK_SECRET`.
3. Locally, `stripe listen --forward-to localhost:5000/api/stripe/webhook` prints a dev `whsec_…`.
4. As a vendor, open Dashboard → Premium → Subscribe, pay with `4242 4242 4242 4242` — Premium activates from the webhook (watch `transactions` in MongoDB); `4000 0000 0000 0341` exercises failed payments.
