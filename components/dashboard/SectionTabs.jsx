"use client";

/**
 * Sticky section switcher for the staff dashboards. Each section is its
 * own short view (no single long page). The bar sticks under the fixed
 * navbar while its section scrolls; it scrolls sideways on small
 * screens if the labels ever outgrow the width.
 * tabs: [{ id, label, count? }] — count renders as a small pill.
 */
export default function SectionTabs({ tabs, value, onChange, ariaLabel = "Dashboard sections" }) {
  return (
    <div className="sticky top-[74px] z-30 -mx-5 bg-canvas px-5 py-2 sm:top-[78px] sm:mx-0 sm:px-0">
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="no-scrollbar flex gap-1 overflow-x-auto rounded-full border border-ink/10 bg-surface p-1"
      >
        {tabs.map((tab) => {
          const active = tab.id === value;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-bold transition-colors ${
                active ? "bg-ink text-canvas" : "text-soft hover:text-ink"
              }`}
            >
              {tab.label}
              {typeof tab.count === "number" && (
                <span
                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1 text-[10px] font-extrabold ${
                    active ? "bg-white/25 text-inherit" : "bg-accent/12 text-accent"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
