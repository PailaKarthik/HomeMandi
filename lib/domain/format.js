/** Shared display formatting (client-safe: no server-only imports). */

/** ₹ amount with Indian digit grouping, e.g. 1150 -> "₹1,150". */
export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString("en-IN")}`;
}

/** "12 Jan, 4:30 pm"-style timestamp for order lists. */
export function formatDateTime(iso) {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}
