/**
 * Demo order storage (localStorage only). Orders placed in this demo stay
 * in the browser — swap these helpers for real API calls later.
 */

const KEY = "hm-demo-orders";

export function getStoredOrders() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrder(order) {
  const orders = [order, ...getStoredOrders()];
  try {
    localStorage.setItem(KEY, JSON.stringify(orders));
  } catch {
    /* storage full/unavailable — demo still completes */
  }
  return orders;
}

export function makeOrderId() {
  return `HM${Date.now().toString().slice(-6)}`;
}
