"use client";

import { motion } from "framer-motion";

/**
 * One-shot scroll reveal (Framer Motion). Opacity-only on purpose:
 * translating sections as they enter the viewport made the whole page
 * feel like it shifts/shakes while scrolling. A quiet fade keeps the
 * polish without any movement.
 */
export default function Reveal({ children, delay = 0, className, once = true }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
