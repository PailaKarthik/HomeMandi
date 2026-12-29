"use client";

import { useEffect, useState } from "react";
import { IconMoon, IconSun } from "@/components/ui/icons";

// Initial theme is set before first paint in app/layout.js.
export default function ThemeToggle() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("hm-theme", next ? "dark" : "light");
    } catch {
      /* private mode — theme will not persist */
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full text-ink transition hover:bg-accent/10 hover:text-accent active:scale-90"
    >
      <span key={dark ? "moon" : "sun"} className="anim-pop grid place-items-center">
        {dark ? <IconMoon width={18} height={18} /> : <IconSun width={18} height={18} />}
      </span>
    </button>
  );
}
