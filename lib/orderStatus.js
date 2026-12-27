/**
 * Order lifecycle — single source of truth for every role.
 *
 * placed → confirmed → preparing → ready → picked_up → delivered
 * cancelled is reachable by customer (placed/confirmed), restaurant
 * (placed/confirmed/preparing) and admin (anything except picked_up/delivered).
 * Delivery: a `ready` order sits in the rider pool; accepting creates an
 * assignment; only the assigned rider can pick up and deliver.
 */
export const ORDER_STATUSES = ["placed", "confirmed", "preparing", "ready", "picked_up", "delivered", "cancelled"];

export const STATUS_LABEL = {
  placed: "Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready for pickup",
  picked_up: "On the way",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const TRANSITIONS = {
  customer: { placed: ["confirmed"], confirmed: ["preparing"], preparing: ["ready"] },
  restaurant: { placed: ["confirmed"], confirmed: ["preparing"], preparing: ["ready"] },
  delivery: { ready: ["picked_up"], picked_up: ["delivered"] },
  admin: {
    placed: ["confirmed"],
    confirmed: ["preparing"],
    preparing: ["ready"],
    ready: ["picked_up"],
  },
};

const CANCEL_FROM = {
  customer: ["placed", "confirmed"],
  restaurant: ["placed", "confirmed", "preparing"],
  admin: ["placed", "confirmed", "preparing", "ready"],
  delivery: [],
};

export function canTransition(role, from, to) {
  if (to === "cancelled") return (CANCEL_FROM[role] || []).includes(from);
  return (TRANSITIONS[role]?.[from] || []).includes(to);
}

export function nextStatus(role, from) {
  const next = Object.entries(TRANSITIONS[role] || {}).find(([k]) => k === from);
  return next ? next[1][0] : null;
}
