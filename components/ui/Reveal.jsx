/**
 * Plain wrapper (formerly a scroll-reveal). Scroll-triggered entrance
 * animations made cards/sections move and re-paint while scrolling —
 * perceived as shaking/hanging. Content now renders statically: zero
 * observers, zero per-scroll work. API kept so callers don't change.
 */
export default function Reveal({ children, className }) {
  return <div className={className}>{children}</div>;
}
