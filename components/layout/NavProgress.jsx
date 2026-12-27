"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Instant navigation feedback: a slim progress bar at the very top that
 * starts the same frame a link is clicked (capture-phase listener), so
 * the user always sees something happening immediately — before the
 * route's loading fallback even swaps in. Hides when the URL changes
 * (navigation landed) or after a failsafe timeout.
 */
function NavProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const timerRef = useRef(null);
  const firstRef = useRef(true);

  // Hide as soon as navigation lands (URL changed).
  useEffect(() => {
    if (firstRef.current) { firstRef.current = false; return; }
    setActive(false);
    if (timerRef.current) { clearTimeout(timerRef.current); timerRef.current = null; }
  }, [pathname, searchParams]);

  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = e.target.closest?.("a[href]");
      if (!anchor || anchor.target === "_blank") return;
      let url;
      try { url = new URL(anchor.href); } catch { return; }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      setActive(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      // Failsafe: never leave the bar running (e.g. same-path search nav).
      timerRef.current = setTimeout(() => setActive(false), 2500);
    };
    const onPop = () => setActive(false);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onPop);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onPop);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-[90] h-[3px] overflow-hidden transition-opacity duration-200 ${
        active ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="h-full w-2/5 animate-navslide rounded-r-full bg-gradient-to-r from-accent to-flame" />
    </div>
  );
}

export default function NavProgress() {
  return (
    <Suspense fallback={null}>
      <NavProgressInner />
    </Suspense>
  );
}
