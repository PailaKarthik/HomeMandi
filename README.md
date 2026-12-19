# Home Mandi — Next.js Demo

A completely clean, front-end-only reimagining of the original Home Mandi
restaurant-ordering demo as a modern **Next.js** project — built to deploy
on **Vercel** with no backend server (so nothing ever sleeps or times out).

> This is a design/demo experience only. Restaurants, dishes, offers and
> prices are mock content carried over from the original project. There are
> **no API calls, no database, and no real payments** — the cart, search,
> filters and theme toggle all work locally in the browser.

## Stack

- **Next.js 15** (App Router) + **React 19**
- **Tailwind CSS 3** with a CSS-variable theme system (light/dark toggle)
- **GSAP + ScrollTrigger** — parallax, giant-word drift, preloader exit
- **Lenis** — smooth scrolling, synced to GSAP's ticker (one clock)
- **Framer Motion** — entrances, reveals, accordion, drawers, micro-interactions
- **Outfit** (default UI font) + **Fraunces italic** (sparing royal accents)
- Next.js `<Image>` with the original local food photography in `public/images/`

## Pages

| Route | Description |
|---|---|
| `/` | App-style home — search, categories, offers, top restaurants, recommended and fresh dishes |
| `/mandis` | All demo dishes with search + Recommended / Mostly ordered / Top rated / Veg / Budget filters |
| `/restaurants` | All demo kitchens with city filter + live search |
| `/restaurants/[slug]` | Kitchen detail with demo menu (Add-to-basket works) |
| `/offers` | Demo offer codes with copy-to-clipboard |
| `/partner` | Partner journey + admin-side preview from the original concept |
| `/login`, `/register` | Fake auth — any details log you in (localStorage demo session) |
| `/checkout` | Delivery form + dummy payment (UPI / card / COD), processing overlay, success screen |
| `/orders` | Demo order history with status timeline, bill breakdown, reorder |
| `/account` | Demo profile, saved addresses, quick links, logout |

Features: simple orbiting mandi-plate loader, route loading screen, slide-in
basket drawer, light/dark themes (persisted), active-header highlighting,
mobile bottom dock with raised basket button, compact food-app-style cards,
fully responsive.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
```

## Build / deploy

```bash
npm run build      # production build
npm run start      # run the production build
```

**Vercel:** import this repo, framework preset **Next.js**, no environment
variables or settings needed — deploy as-is.

## Project structure

```
app/                  routes, layout, loading, 404, globals.css (theme tokens)
components/           Navbar, Hero, cards, cart, preloader, smooth-scroll…
lib/data.js           all mock demo content (kitchens, dishes, offers…)
public/images/        local food photography (menu + restaurant covers)
tailwind.config.js    theme colours/fonts wired to CSS variables
```
