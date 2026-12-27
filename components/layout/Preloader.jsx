"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import PlateLoader from "@/components/ui/PlateLoader";

/**
 * Minimal loader: blurred backdrop over the page, just the orbiting
 * food icons. No text, no progress bar, short on-screen time.
 * Exits with a quick fade and signals the hero entrance via `hm:loaded`.
 */
export default function Preloader() {
  const [gone, setGone] = useState(false);
  const rootRef = useRef(null);
  const doneRef = useRef(false);

  useEffect(() => {
    // No body-overflow lock: the overlay is pointer-events-none, so the
    // page stays scrollable immediately (a lock made scrolling feel hung).
    const finish = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      window.dispatchEvent(new CustomEvent("hm:loaded"));
      const el = rootRef.current;
      if (el) {
        gsap.to(el, {
          opacity: 0,
          scale: 0.97,
          duration: 0.25,
          ease: "power2.out",
          onComplete: () => setGone(true),
        });
      } else {
        setGone(true);
      }
    };

    const timer = window.setTimeout(finish, 400);
    const failsafe = window.setTimeout(finish, 3500);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(failsafe);
    };
  }, []);

  if (gone) return null;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-label="Loading Home Mandi"
      className="pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-canvas/40 backdrop-blur-md"
    >
      <PlateLoader className="h-36 w-36 sm:h-40 sm:w-40" />
    </div>
  );
}
