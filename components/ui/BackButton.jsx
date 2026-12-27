"use client";

import { useRouter } from "next/navigation";

/** Small round back arrow for page headers (falls back to a safe page). */
export default function BackButton({ fallback = "/" }) {
  const router = useRouter();
  return (
    <button
      type="button"
      aria-label="Go back"
      onClick={() => {
        if (window.history.length > 1) router.back();
        else router.push(fallback);
      }}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 bg-card text-ink transition-colors hover:border-accent hover:text-accent"
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M19 12H5" />
        <path d="m11 18-6-6 6-6" />
      </svg>
    </button>
  );
}
