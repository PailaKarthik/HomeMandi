/**
 * Home Mandi — demo data layer.
 *
 * Everything in this file is static mock content carried over from the
 * original demo project (restaurant line-up, mandi theme, steel-thali
 * concept). There is intentionally NO network/backend here: the whole
 * site is a front-end demo that can be deployed anywhere (e.g. Vercel)
 * with zero connections.
 */

export const RESTAURANTS = [
  {
    slug: "royal-mandi-house",
    name: "Royal Mandi House",
    city: "Hyderabad",
    area: "Banjara Hills",
    cuisine: "Yemeni & Arabic Mandi",
    rating: 4.8,
    reviews: 2314,
    time: "30–40 min",
    minOrder: 199,
    image: "/images/restaurants/royal-mandi-house.webp",
    tagline: "Slow-smoked mandi from an underground oven, with tangy daqoos.",
    delivery: "Free delivery",
  },
  {
    slug: "arabian-nights-mandi",
    name: "Arabian Nights Mandi",
    city: "Hyderabad",
    area: "Madhapur",
    cuisine: "Arabic Grill & Mandi",
    rating: 4.7,
    reviews: 1876,
    time: "35–45 min",
    minOrder: 249,
    image: "/images/restaurants/arabian-nights-mandi.webp",
    tagline: "Charcoal-kissed grills and saffron rice under the desert stars.",
    delivery: "Free delivery",
  },
  {
    slug: "mandi-mahal",
    name: "Mandi Mahal",
    city: "Secunderabad",
    area: "Paradise Circle",
    cuisine: "Hyderabadi Mandi",
    rating: 4.6,
    reviews: 1540,
    time: "30–40 min",
    minOrder: 179,
    image: "/images/restaurants/mandi-mahal.webp",
    tagline: "A palace of platters — family-sized mandi feasts and kebabs.",
    delivery: "Free delivery",
  },
  {
    slug: "desert-spice-mandi",
    name: "Desert Spice Mandi",
    city: "Hyderabad",
    area: "Gachibowli",
    cuisine: "Yemeni Mandi",
    rating: 4.6,
    reviews: 1204,
    time: "35–50 min",
    minOrder: 299,
    image: "/images/restaurants/desert-spice-mandi.webp",
    tagline: "Deep spice, smoky rice, and chicken that falls off the bone.",
    delivery: "₹30 delivery",
  },
  {
    slug: "sultans-mandi-court",
    name: "Sultan's Mandi Court",
    city: "Hyderabad",
    area: "Begumpet",
    cuisine: "Royal Arabic",
    rating: 4.9,
    reviews: 2688,
    time: "25–35 min",
    minOrder: 349,
    image: "/images/restaurants/sultans-mandi-court.webp",
    tagline: "The court's signature madfoon, plated like a ceremony.",
    delivery: "Free delivery",
  },
  {
    slug: "old-city-mandi-junction",
    name: "Old City Mandi Junction",
    city: "Hyderabad",
    area: "Charminar",
    cuisine: "Old City Classics",
    rating: 4.5,
    reviews: 1980,
    time: "30–45 min",
    minOrder: 149,
    image: "/images/restaurants/old-city-mandi-junction.webp",
    tagline: "Where the old city gathers — generous portions, honest prices.",
    delivery: "₹20 delivery",
  },
  {
    slug: "al-noor-mandi",
    name: "Al Noor Mandi",
    city: "Hyderabad",
    area: "Masab Tank",
    cuisine: "Arabic & Shawarma",
    rating: 4.6,
    reviews: 1102,
    time: "25–35 min",
    minOrder: 199,
    image: "/images/restaurants/al-noor-mandi.webp",
    tagline: "Bright, fresh, and fast — mandi bowls and shawarma plates.",
    delivery: "Free delivery",
  },
  {
    slug: "vizag-mandi-bay",
    name: "Vizag Mandi Bay",
    city: "Visakhapatnam",
    area: "Beach Road",
    cuisine: "Coastal Mandi",
    rating: 4.7,
    reviews: 1320,
    time: "35–45 min",
    minOrder: 229,
    image: "/images/restaurants/vizag-mandi-bay.webp",
    tagline: "Sea-breeze mandi with grilled fish and coastal spices.",
    delivery: "Free delivery",
  },
  {
    slug: "uddanam-mandi-house",
    name: "Uddanam Mandi House",
    city: "Srikakulam",
    area: "Main Road",
    cuisine: "Regional Mandi",
    rating: 4.5,
    reviews: 864,
    time: "30–40 min",
    minOrder: 169,
    image: "/images/restaurants/uddanam-mandi-house.webp",
    tagline: "A neighbourhood house of mandi, made the slow way.",
    delivery: "₹25 delivery",
  },
  {
    slug: "godavari-mandi-mahal",
    name: "Godavari Mandi Mahal",
    city: "Rajahmundry",
    area: "Danavaipeta",
    cuisine: "Godavari Specials",
    rating: 4.6,
    reviews: 977,
    time: "30–45 min",
    minOrder: 189,
    image: "/images/restaurants/godavari-mandi-mahal.webp",
    tagline: "River-city flavours meet the royal mandi platter.",
    delivery: "Free delivery",
  },
  {
    slug: "kakinada-coastal-mandi",
    name: "Kakinada Coastal Mandi",
    city: "Kakinada",
    area: "Port Beach",
    cuisine: "Coastal Mandi",
    rating: 4.7,
    reviews: 1045,
    time: "35–50 min",
    minOrder: 219,
    image: "/images/restaurants/kakinada-coastal-mandi.webp",
    tagline: "Prawns, fish, and mandi rice the coastal way.",
    delivery: "Free delivery",
  },
];

export const DISHES = [
  {
    id: "royal-platter",
    name: "Royal Madfoon Platter",
    desc: "Our signature slow-smoked chicken over saffron rice, daqoos, salad and warm bread.",
    price: 349,
    image: "/images/menu/royal-platter.webp",
    rating: 4.9,
    time: "35 min",
    tag: "Bestseller",
    veg: false,
    serves: "Serves 1–2",
  },
  {
    id: "family-mandi-platter",
    name: "Family Mandi Platter",
    desc: "A grand sharing platter — chicken, rice, kebabs, soup, salad and desserts for the table.",
    price: 899,
    image: "/images/menu/family-mandi-platter.webp",
    rating: 4.8,
    time: "45 min",
    tag: "For the family",
    veg: false,
    serves: "Serves 4–5",
  },
  {
    id: "chicken-mandi",
    name: "Classic Chicken Mandi",
    desc: "Charcoal chicken with fragrant long-grain rice, fried onions and spicy tomato daqoos.",
    price: 279,
    image: "/images/menu/chicken-mandi.webp",
    rating: 4.7,
    time: "30 min",
    tag: "Slow-cooked",
    veg: false,
    serves: "Serves 1",
  },
  {
    id: "mutton-mandi",
    name: "Mutton Mandi",
    desc: "Tender mutton layered through spiced rice, finished with nuts and a squeeze of lime.",
    price: 399,
    image: "/images/menu/mutton-mandi.webp",
    rating: 4.8,
    time: "40 min",
    tag: "Chef's pick",
    veg: false,
    serves: "Serves 1–2",
  },
  {
    id: "roasted-chicken-mandi",
    name: "Roasted Chicken Mandi",
    desc: "Oven-roasted chicken, saffron rice, mirchi salan and a cooling mint raita.",
    price: 299,
    image: "/images/menu/roasted-chicken-mandi.webp",
    rating: 4.6,
    time: "35 min",
    tag: "Steel thali",
    veg: false,
    serves: "Serves 1",
  },
  {
    id: "seafood-platter",
    name: "Coastal Seafood Platter",
    desc: "Grilled fish, prawn curry and mandi rice — the coast on one generous plate.",
    price: 549,
    image: "/images/menu/seafood-platter.webp",
    rating: 4.7,
    time: "40 min",
    tag: "Coastal",
    veg: false,
    serves: "Serves 2",
  },
  {
    id: "kebab-platter",
    name: "Mixed Grill Kebab Platter",
    desc: "Charcoal kebabs, shawarma strips, hummus, pickles and freshly baked khubz.",
    price: 449,
    image: "/images/menu/kebab-platter-2.webp",
    rating: 4.7,
    time: "30 min",
    tag: "From the grill",
    veg: false,
    serves: "Serves 2",
  },
  {
    id: "falafel-plate",
    name: "Falafel & Hummus Plate",
    desc: "Crisp falafel, creamy hummus, chopped salad and tahini — bright and veg-friendly.",
    price: 199,
    image: "/images/menu/falafel.webp",
    rating: 4.5,
    time: "20 min",
    tag: "Veg",
    veg: true,
    serves: "Serves 1",
  },
];

/** Extra menu-pool used to build each restaurant's demo menu. */
export const MENU_POOL = [
  { id: "chicken-65", name: "Chicken 65", desc: "Fiery, curry-leaf tossed chicken bites.", price: 229, image: "/images/menu/chicken-65.webp", rating: 4.6, time: "20 min", tag: "Starter", veg: false, serves: "Serves 1" },
  { id: "mandi-soup", name: "Mandi Soup", desc: "A warm, spiced starter broth — the mandi ritual begins here.", price: 99, image: "/images/menu/mandi-soup.webp", rating: 4.4, time: "10 min", tag: "Starter", veg: true, serves: "Serves 1" },
  { id: "hummus-plate", name: "Hummus Plate", desc: "Silky hummus, olive oil pool, warm khubz wedges.", price: 169, image: "/images/menu/hummus.webp", rating: 4.5, time: "10 min", tag: "Starter", veg: true, serves: "Serves 1–2" },
  { id: "hyderabadi-biryani", name: "Hyderabadi Biryani", desc: "Dum-sealed biryani with mirchi ka salan and raita.", price: 259, image: "/images/menu/hyderabadi-biryani.webp", rating: 4.7, time: "30 min", tag: "Main", veg: false, serves: "Serves 1" },
  { id: "shawarma-plate", name: "Shawarma Plate", desc: "Shaved chicken, garlic toum, pickles and fries.", price: 219, image: "/images/menu/shawarma-plate.webp", rating: 4.6, time: "20 min", tag: "Main", veg: false, serves: "Serves 1" },
  { id: "saffron-rice", name: "Saffron Rice & Salan", desc: "Golden saffron rice with a gentle, warming salan.", price: 149, image: "/images/menu/saffron-rice.webp", rating: 4.5, time: "15 min", tag: "Veg main", veg: true, serves: "Serves 1" },
  { id: "andhra-thali", name: "Andhra Veg Thali", desc: "Rice, curries, dal, curd and appadam — a full veg spread.", price: 189, image: "/images/menu/andhra-thali.webp", rating: 4.5, time: "20 min", tag: "Veg main", veg: true, serves: "Serves 1" },
  { id: "mint-lassi", name: "Mint Lassi", desc: "Cool, creamy and lightly spiced — the perfect mandi sidekick.", price: 89, image: "/images/menu/mint-lassi.webp", rating: 4.6, time: "5 min", tag: "Drink", veg: true, serves: "Serves 1" },
  { id: "arabic-tea", name: "Arabic Tea", desc: "Spiced tea poured the traditional way.", price: 69, image: "/images/menu/arabic-tea.webp", rating: 4.4, time: "5 min", tag: "Drink", veg: true, serves: "Serves 1" },
];

export const OFFERS = [
  {
    code: "ROYAL20",
    title: "20% off your first mandi",
    desc: "New to Home Mandi? Take 20% off any platter, up to ₹150.",
    value: "20% OFF",
    note: "Valid on orders above ₹299 · Demo code",
  },
  {
    code: "FAMILYFEAST",
    title: "Family feast Friday",
    desc: "Flat ₹250 off the Family Mandi Platter, every Friday.",
    value: "₹250 OFF",
    note: "One per order · Demo code",
  },
  {
    code: "THALIBACK",
    title: "Thali deposit back ×2",
    desc: "Return your steel thali on time and earn double loyalty points.",
    value: "2× POINTS",
    note: "On verified thali returns · Demo code",
  },
  {
    code: "COASTAL15",
    title: "Coastal days, 15% off",
    desc: "Seafood platters and grilled fish at 15% off, all week.",
    value: "15% OFF",
    note: "Vizag & Kakinada kitchens · Demo code",
  },
  {
    code: "FIRST100",
    title: "Flat ₹100 off first order",
    desc: "New users get ₹100 off on orders above ₹499.",
    value: "₹100 OFF",
    note: "New users · Demo code",
  },
  {
    code: "BIRYANI30",
    title: "30% off biryani",
    desc: "All biryanis at 30% off, up to ₹120.",
    value: "30% OFF",
    note: "On biryani dishes · Demo code",
  },
  {
    code: "ZERODEP",
    title: "Zero thali deposit, first order",
    desc: "Steel-thali deposit waived on your first order.",
    value: "ZERO DEPOSIT",
    note: "First order · Demo code",
  },
  {
    code: "STUDENT15",
    title: "Student treats, 15% off",
    desc: "15% off everything with a demo student code.",
    value: "15% OFF",
    note: "All day · Demo code",
  },
];

export const TESTIMONIALS = [
  {
    quote:
      "The madfoon tastes like it came straight out of a clay oven in Sana'a. The steel thali return made the whole meal feel special.",
    name: "Ayesha R.",
    role: "Foodie · Hyderabad",
    rating: 5,
  },
  {
    quote:
      "We ordered the family platter for ten people. Generous, fragrant, and the saffron rice alone is worth it.",
    name: "Mohammed F.",
    role: "Family dinner · Secunderabad",
    rating: 5,
  },
  {
    quote:
      "Clean app, honest prices, and returning the thali took two minutes. This is how food delivery should feel.",
    name: "Priya S.",
    role: "Regular · Visakhapatnam",
    rating: 5,
  },
];

export const FAQS = [
  {
    q: "Is Home Mandi a real food-delivery service?",
    a: "This website is a design demo. The restaurants, menus and prices shown are illustrative, and no real orders or payments are processed — it showcases how the full Home Mandi experience could feel.",
  },
  {
    q: "What is the steel thali 'Smart Return' system?",
    a: "In the original Home Mandi concept, select meals arrive in a reusable steel thali with a small refundable deposit. Return it at pickup, and the deposit comes back to you — good food, zero plastic, and a little ceremony in every meal.",
  },
  {
    q: "I own a restaurant. How do I partner with Home Mandi?",
    a: "Partners apply with their kitchen and business details, Home Mandi reviews and approves the application, and then the restaurant gets its own dashboard for menus, orders, earnings and offers. Explore the Partner section for a preview.",
  },
  {
    q: "Can I see the admin side?",
    a: "Yes — the demo includes an admin preview: restaurant approvals, orders, payments, coupons, support, and an audit log of every action taken on the platform.",
  },
];

export const CITIES = [...new Set(RESTAURANTS.map((r) => r.city))];

export function getRestaurant(slug) {
  return RESTAURANTS.find((r) => r.slug === slug);
}

/** Builds a believable 6-item demo menu, rotated per restaurant. */
export function getMenuFor(restaurant) {
  const idx = RESTAURANTS.findIndex((r) => r.slug === restaurant.slug);
  const mains = DISHES.slice(idx % DISHES.length, (idx % DISHES.length) + 3);
  const wrap = (arr, n) => arr.slice(0, n);
  const starters = wrap(MENU_POOL.slice(idx % 3, (idx % 3) + 2).concat(MENU_POOL.slice(0, 1)), 2);
  const extras = [MENU_POOL[6], MENU_POOL[7], MENU_POOL[8]];
  return { starters, mains: mains.length === 3 ? mains : DISHES.slice(0, 3), extras };
}

export const ALL_DISHES = [...DISHES, ...MENU_POOL];
