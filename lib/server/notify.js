import { query } from "./db";

/**
 * In-app notifications. Best-effort by design: called AFTER the main
 * transaction commits, and failures are logged, never thrown — a missed
 * notification must never break an order.
 */
export async function notifyUsers(userIds, { type, title, body = "", orderId = null }) {
  const targets = [...new Set((userIds || []).filter(Boolean))];
  if (targets.length === 0) return;
  try {
    for (const userId of targets) {
      await query(
        "INSERT INTO notifications (user_id, type, title, body, order_id) VALUES ($1,$2,$3,$4,$5)",
        [userId, type, title, body, orderId]
      );
    }
  } catch (err) {
    console.warn("[notify] failed:", err.message);
  }
}

/** Every active user of a role (e.g. all riders when an order is ready). */
export async function notifyRole(role, notification) {
  try {
    const { rows } = await query("SELECT id FROM users WHERE role = $1 AND is_active = true", [role]);
    await notifyUsers(rows.map((r) => r.id), notification);
  } catch (err) {
    console.warn("[notify] role lookup failed:", err.message);
  }
}
