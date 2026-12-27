"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Lenis smooth scroll with its built-in rAF driver (autoRaf).
 *
 * Deliberately NOT coupled to GSAP/ScrollTrigger: nothing on the site
 * uses ScrollTrigger animations, and syncing a second engine into every
 * scroll tick made scrolling judder ("everything shakes while
 * scrolling"). One driver, native scroll position, no competing
 * transforms. Respects prefers-reduced-motion by not initialising
 * Lenis at all.
 */
export default function SmoothScroll({ children }) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 0.9,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.2,
      autoRaf: true,
    });

    // Smooth in-page anchor navigation with a fixed-header offset.
    const onAnchorClick = (event) => {
      const anchor = event.target.closest?.('a[href^="#"]');
      if (!anchor) return;
      const id = anchor.getAttribute("href");
      if (!id || id === "#") return;
      const target = document.querySelector(id);
      if (target) {
        event.preventDefault();
        lenis.scrollTo(target, { offset: -96, duration: 1.4 });
      }
    };
    document.addEventListener("click", onAnchorClick);

    return () => {
      document.removeEventListener("click", onAnchorClick);
      lenis.destroy();
    };
  }, []);

  return children;
}
