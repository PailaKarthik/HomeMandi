/**
 * Scroll behaviour: native browser scrolling, deliberately.
 *
 * JS smooth-scroll engines (Lenis et al.) re-position the page on every
 * animation frame — on weaker machines that reads as the whole UI
 * hanging/shaking while scrolling up and down. Native scrolling is
 * compositor-driven, cannot judder, and needs zero per-frame JS.
 * This component is now a pass-through kept for layout structure.
 */
export default function SmoothScroll({ children }) {
  return children;
}
