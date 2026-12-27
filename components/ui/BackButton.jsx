"use client";

import { useRouter } from "next/navigation";

/** Simple plain back arrow — just an orange arrow, no box or outline. */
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
      className="grid h-9 w-9 shrink-0 place-items-center text-accent transition-transform hover:-translate-x-0.5 active:scale-90"
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M19 12H5" />
        <path d="m11 18-6-6 6-6" />
      </svg>
    </button>
  );
}
