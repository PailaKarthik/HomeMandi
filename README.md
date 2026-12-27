# Home Mandi

A full-stack food-ordering demo — **Next.js 15** frontend + **Next.js API routes** backend
on **Neon Postgres**, with four role-based dashboards (Admin, Customer, Restaurant, Delivery).

> Payments are dummy (UPI/card/COD recorded as paid/pending — no charge is processed),
> but accounts, menus, orders, coupons and deliveries are **fully real** against the database.

## Stack

- **Next.js 15** (App Router) + **React 19**, deployed on **Vercel**
- **Neon Postgres** via `pg` (pooled connection string), SQL migrations in `migrations/`
- **Auth:** bcrypt password hashing + JWT bearer tokens, role guards on every protected route
- **Validation:** zod schemas on all API inputs; server-side price recomputation (client prices never trusted)
- **Tailwind CSS 3** theme system (light/dark), **native scrolling** (no JS scroll engine — zero scroll-triggered animation, glitch-free), **Framer Motion** micro-interactions
- Outfit (UI font) + Fraunces italic accents; local food photography in `public/images/`

## Setup

```bash
npm install
cp .env.example .env         # fill DATABASE_URL (Neon) + JWT_SECRET
npm run db:migrate           # create tables on your Neon database
npm run db:seed              # OPTIONAL showcase data: 11 kitchens, menus, coupons, 3 banners, demo accounts
npm run dev                  # http://localhost:3000
```

> The seed is **dummy data for testing/showcase only** (source:
> `lib/data/catalog.js`, removable any time — delete `scripts/seed.mjs`
> + `lib/data/` and the demo rows in Postgres). Demo logins after seeding:
> `admin@homemandi.demo / Admin@123`, `customer@homemandi.demo / Customer@123`,
> `owner@homemandi.demo…owner11@… / Owner@123`, `rider@homemandi.demo / Rider@123`.

The database is Neon Postgres only — set `DATABASE_URL` to your Neon's
**pooled** connection string (`?sslmode=verify-full`).

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Neon **pooled** connection string (`?sslmode=verify-full`) |
| `JWT_SECRET` | yes (production) | Long random string, e.g. `openssl rand -hex 32` |

## First admin account

There is no seed data and no built-in admin — accounts are managed in
Postgres. Create the first admin directly in the database (the migration
enables `pgcrypto`, so `crypt(..., gen_salt('bf'))` produces a bcrypt hash
compatible with the app's login):

```sql
INSERT INTO users (name, email, password_hash, role)
VALUES ('Admin', 'admin@your-domain.com', crypt('YourStrongPassword', gen_salt('bf')), 'admin');
```

From then on, admins manage everything from the dashboard at `/`
(sections under `/admin/*`) — including
changing any user's role or removing accounts. Customers, restaurant owners
and riders self-register normally (registration can never create an admin).
Restaurant owners apply from the Partner page (`/partner`); admins review
requests in `/admin/applications` and approve (creates the
restaurant + upgrades the applicant to the restaurant role) or reject.
There is no static/demo dataset — every page renders
live Postgres content (empty tables show proper empty states).

## Roles & dashboards

| Role | Dashboard | Can do |
|---|---|---|
| `customer` | `/orders`, `/account` | Browse, cart, coupons, checkout, track & cancel orders, reorder |
| `restaurant` | `/dashboard/restaurant` | Apply to list, manage own menu (add/price/activate), move orders `placed → confirmed → preparing → ready` |
| `delivery` | `/dashboard/delivery` | See ready-order pool, accept (atomic — one rider wins), mark picked up / delivered (COD marked paid on delivery) |
| `admin` | `/` itself is the dashboard (sections under `/admin/*`) | Overview stats, partner requests (approve creates restaurant + assigns restaurant role), approve/reject/suspend kitchens, users & roles (edit role, block, remove), coupons, home banners, all orders with cancel/advance. Admins see only the dashboard — middleware sends them there from every customer page |

`/dashboard` redirects each role to its home. Order status is one shared
state machine (`lib/domain/order-status.js`); every transition is role-checked server-side,
and mixed-restaurant carts split into one order per kitchen at checkout.

**RBAC enforcement:** every protected API route checks the JWT role server-side
(`requireRole` in `lib/server/http.js`, roles defined once in `lib/domain/roles.js`),
plus ownership checks (owners/riders/customers only touch their own records).
Page-level guards mirror this: logged-out users are sent to login, wrong-role
users see the 403 Access Denied page (`/access-denied`) with a link to their own
dashboard, and unknown URLs render the 404 page.

## Pages

| Route | Description |
|---|---|
| `/` | App home — search, categories, offers, top restaurants, filtered mandis, fresh additions |
| `/mandis` | All dishes with search + Recommended / Mostly ordered / Top rated / Veg / Budget filters |
| `/restaurants`, `/restaurants/[slug]` | Kitchens with city filter + live search; detail with grouped menu and text reviews (verified buyers only, rating summary drives the displayed rating) |
| `/offers` | Coupons with copy-to-clipboard |
| `/login`, `/register` | Real auth (JWT session) |
| `/cart` | Your cart — quantities, subtotal, clear; "Place order" goes to checkout (cart buttons navigate here directly) |
| `/checkout` | Delivery form, coupon apply, dummy payment (UPI/card/COD), server-priced orders — customer login required |
| `/orders` | Your orders with live status timeline, bill, cancel & reorder |
| `/account` | Profile, role-aware menu (incl. Dashboard), logout |
| `/partner` | Partner story + application entry point |

All content is dynamic from Postgres — restaurants, menus, coupons, cities,
categories and reviews are queried live; there is no bundled demo dataset.
Authenticated flows require the database (clear 503 if unconfigured).

## API (selected)

- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Public: `GET /api/restaurants`, `GET /api/restaurants/[slug]`, `GET /api/mandis`, `GET /api/banners`
- Home: admin banners carousel → circular restaurant icons → most popular (real order counts) → recommendations (repeat buyers only) → newly arrived → popular restaurants. Coupons live on `/offers` (compact cards), not the home page — a slim auto-rotating offers strip (prev/next + tap-to-copy) sits above the navbar site-wide.
- Recommendations: `GET /api/recommendations` (customer; from recent delivered orders' kitchens/tags)
- Banners (admin): `GET/POST /api/admin/banners`, `PATCH/DELETE /api/admin/banners/[id]` — image URL or≤2MB upload (data URL), link, sort order, activate/hide
- Reviews: `GET/POST /api/restaurants/[slug]/reviews` (POST needs a delivered order; one per customer per kitchen, editable), `DELETE /api/reviews/[id]` (author or admin)
- Notifications: `GET /api/notifications`, `POST /api/notifications/read` — generated on order placed/status changes/pickup-ready/delivered/cancelled
- Orders: `POST /api/orders`, `GET /api/orders`, `GET /api/orders/[id]`, `POST /api/orders/[id]/cancel`
- Coupons: `POST /api/coupons/validate`
- Restaurant: `POST /api/restaurant/apply`, `GET /api/restaurant/me`, menu CRUD under `/api/restaurant/menu`, order flow under `/api/restaurant/orders`
- Delivery: `GET /api/delivery/available`, `GET /api/delivery/mine`, `POST /api/delivery/orders/[id]/accept`, `PATCH /api/delivery/orders/[id]`
- Admin: `/api/admin/stats`, `/api/admin/restaurants`, `/api/admin/users`, `/api/admin/coupons`, `/api/admin/orders`, `/api/admin/applications` (+ `[id]` approve/reject)
- Partner: `GET/POST /api/partner/apply` (login required; status tracked on `/partner`)
- Addresses: `GET/POST /api/addresses`, `PATCH/DELETE /api/addresses/[id]` (owner-only; used at checkout + My Account → Saved addresses)

## Build / deploy

```bash
npm run build
npm run start
```

**Vercel:** import this repo, set `DATABASE_URL` + `JWT_SECRET`, deploy.
After the first deploy, run `npm run db:migrate` once from your machine
against the Neon database to create the tables, then create the first admin
(see "First admin account" above).

**Region:** `vercel.json` pins functions to Singapore (`sin1`) — create the
Neon project in **AWS Asia Pacific (Singapore)** (`aws-ap-southeast-1`) so
functions and database are co-located (~1–5ms queries vs ~40–80ms cross-region).

## Project structure

Routes live in `app/`; everything reusable is grouped by concern outside it:

```
app/                            pages, dashboards, API route handlers (thin)
components/
  layout/                       app shell: Navbar, Footer, MobileBottomNav
  ui/                           primitives: icons, PlateLoader, Reveal, ThemeToggle
  cards/                        DishCard, RestaurantCard, OfferCard
  auth/  home/  explorers/  reviews/   feature-specific components
providers/                      AuthProvider, CartProvider, SmoothScroll (native-scroll pass-through)
lib/
  client/                       browser API client (JWT fetch)
  server/                       db pool, auth/JWT, http helpers, catalog + order queries, notifications
  domain/                       pure rules: pricing, order-status, roles (RBAC), formatting
  data/                         dummy catalog read ONLY by scripts/seed.mjs (app never imports it)
migrations/                     SQL schema (applied in order by scripts/migrate.mjs)
scripts/                        db:migrate + db:seed (dummy showcase data) entry points
public/images/                  local food photography (only images referenced in code)
```
