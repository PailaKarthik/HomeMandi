import { redirect } from "next/navigation";

/**
 * There is no separate cart page anymore — the cart button goes
 * straight to checkout, which shows the items and completes the order.
 * (Old /cart links redirect here so bookmarks still work.)
 */
export default function CartPage() {
  redirect("/checkout");
}
