/**
 * Icons-only loader: a plate outline in the centre with simple line icons
 * of mandi items (drumstick, chilli, lemon, leaf, onion rings, rice stalk)
 * orbiting around it. Fully transparent background — no text, no bar,
 * no solid shapes that look like photos.
 */

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function DrumstickIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" {...stroke} aria-hidden>
      <ellipse cx="15" cy="9" rx="6" ry="5" transform="rotate(45 15 9)" />
      <path d="M11.2 12.8 7 17" />
      <circle cx="5.8" cy="17.9" r="1.9" />
      <circle cx="8.3" cy="20.3" r="1.9" />
    </svg>
  );
}

function ChilliIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" {...stroke} aria-hidden>
      <path d="M19.5 4.5C20 10.5 16 15.5 10 17.8c-2.6.9-5.2 1.2-7.2 1.2 1-2.1 2.2-3.7 4.2-4.7C10.2 12.6 13.2 9.6 14.8 6c.8-1.8 2.3-2.5 4.7-1.5Z" />
      <path d="M19.5 4.5c.4-1.7 1.4-2.7 3-3" />
    </svg>
  );
}

function LemonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" {...stroke} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5.5" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
    </svg>
  );
}

function LeafIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" {...stroke} aria-hidden>
      <path d="M20 4C10 4 4 10 4 20c10 0 16-6 16-16Z" />
      <path d="M4 20C7 14 11 10 17 7" />
    </svg>
  );
}

function OnionIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" {...stroke} aria-hidden>
      <circle cx="11" cy="12" r="8" />
      <circle cx="11" cy="12" r="3.8" />
      <path d="M11 4c1.8-1.6 3.8-2 6-1.5" />
    </svg>
  );
}

function RiceIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full" {...stroke} aria-hidden>
      <path d="M12 22V9" />
      <path d="M12 9c-2.8.2-5-1.6-5.2-4.4C9.4 4.8 11.6 6.4 12 9Z" />
      <path d="M12 9c2.8.2 5-1.6 5.2-4.4C14.6 4.8 12.4 6.4 12 9Z" />
      <path d="M12 14c-2.8.2-5-1.6-5.2-4.4 2.6.2 4.8 1.8 5.2 4.4Z" />
      <path d="M12 14c2.8.2 5-1.6 5.2-4.4-2.6.2-4.8 1.8-5.2 4.4Z" />
      <path d="M12 19c-2.6.2-4.7-1.5-4.9-4.1 2.4.2 4.5 1.7 4.9 4.1Z" />
      <path d="M12 19c2.6.2 4.7-1.5 4.9-4.1-2.4.2-4.5 1.7-4.9 4.1Z" />
    </svg>
  );
}

/**
 * Six items evenly spaced on a circle: 60° apart, identical radius (38%),
 * centred at (50%, 50%). Each box is 15% wide, so left/top = centre − 7.5%.
 */
const ITEMS = [
  { Icon: DrumstickIcon, color: "text-[#c47b3a]", style: { left: "42.5%", top: "4.5%" }, delay: "0s" },
  { Icon: ChilliIcon, color: "text-red-500", style: { left: "75.4%", top: "23.5%" }, delay: "0.5s" },
  { Icon: LemonIcon, color: "text-yellow-500", style: { left: "75.4%", top: "61.5%" }, delay: "1s" },
  { Icon: LeafIcon, color: "text-green-500", style: { left: "42.5%", top: "80.5%" }, delay: "1.5s" },
  { Icon: OnionIcon, color: "text-[#b48ac2]", style: { left: "9.6%", top: "61.5%" }, delay: "2s" },
  { Icon: RiceIcon, color: "text-accent", style: { left: "9.6%", top: "23.5%" }, delay: "2.5s" },
];

export default function PlateLoader({ className = "h-36 w-36" }) {
  return (
    <div className={`relative ${className}`} aria-hidden>
      {/* orbiting food icons */}
      <div className="plate-orbit absolute inset-0">
        {ITEMS.map(({ Icon, color, style, delay }, i) => (
          <span key={i} className={`plate-counter absolute h-[15%] w-[15%] ${color}`} style={style}>
            <span className="block h-full w-full animate-floaty" style={{ animationDelay: delay, animationDuration: "1.6s" }}>
              <Icon />
            </span>
          </span>
        ))}
      </div>

      {/* plate outline in the centre */}
      <svg viewBox="0 0 64 64" className="absolute left-1/2 top-1/2 h-[44%] w-[44%] -translate-x-1/2 -translate-y-1/2 text-accent" aria-hidden>
        <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <path d="M22 14c-1.8 2.4 1.8 3.2 0 5.6" opacity="0.65" />
          <path d="M32 11c-1.8 2.4 1.8 3.2 0 5.6" />
          <path d="M42 14c-1.8 2.4 1.8 3.2 0 5.6" opacity="0.65" />
          <path d="M11 40a21 17 0 0 1 42 0" />
          <circle cx="32" cy="21.5" r="2.4" />
          <path d="M5 44h54" />
          <path d="M10 50h44" opacity="0.55" />
        </g>
      </svg>
    </div>
  );
}
