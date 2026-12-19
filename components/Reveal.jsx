"use client";

import { motion } from "framer-motion";

/**
 * One-shot scroll reveal (Framer Motion). Wrap any server-rendered
 * section/card for a soft rise-in as it enters the viewport.
 */
export default function Reveal({ children, delay = 0, y = 28, className, once = true }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-60px" }}
      transition={{ duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
