"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IconMoon, IconSun } from "@/components/ui/icons";

/**
 * Light/dark toggle. The initial state is set before first paint by the
 * inline script in app/layout.js (reads localStorage, defaults to dark),
 * so there is never a flash of the wrong theme.
 */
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
      /* private mode — theme simply won't persist */
    }
  };

  return (
    <motion.button
      type="button"
      onClick={toggle}
      whileTap={{ scale: 0.88 }}
      aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
      title={dark ? "Switch to light theme" : "Switch to dark theme"}
      className="relative grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full border border-ink/15 bg-card/60 text-ink transition-[border-color,color,box-shadow] duration-200 hover:border-accent/60 hover:text-accent hover:shadow-glow"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={dark ? "moon" : "sun"}
          initial={{ y: 12, opacity: 0, rotate: -60 }}
          animate={{ y: 0, opacity: 1, rotate: 0 }}
          exit={{ y: -12, opacity: 0, rotate: 60 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="grid place-items-center"
        >
          {dark ? <IconMoon width={18} height={18} /> : <IconSun width={18} height={18} />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
