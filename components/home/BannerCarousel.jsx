"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconArrow } from "@/components/ui/icons";

const AUTO_MS = 5000;

/**
 * Home banner carousel — admin-managed banners, auto-rotating with manual
 * dots/swipe. Internal links navigate in-app; external open in a new tab.
 */
export default function BannerCarousel({ banners }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const touchX = useRef(null);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const go = useCallback(
    (next) => setIndex(((next % banners.length) + banners.length) % banners.length),
    [banners.length]
  );

  useEffect(() => {
    if (paused || tabHidden || banners.length < 2) return;
    const t = setInterval(() => go(index + 1), AUTO_MS);
    return () => clearInterval(t);
  }, [index, paused, tabHidden, banners.length, go]);

  if (!banners?.length) return null;

  return (
    <section aria-label="Offers and highlights" className="shell mt-2 sm:mt-4">
      <div
        className="relative overflow-hidden rounded-[22px] border border-ink/10 shadow-lift"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
        onTouchEnd={(e) => {
          if (touchX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchX.current;
          if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
          touchX.current = null;
          setPaused(false);
        }}
      >
        <div
          className="flex transition-transform duration-500 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {banners.map((b) => {
            const inner = (
              <>
                {/* plain img: banner sources include data: uploads + external URLs */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.imageUrl} alt={b.title} className="absolute inset-0 h-full w-full object-cover" />
                <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="relative flex h-full flex-col justify-end p-5 text-white sm:p-7">
                  <p className="balance max-w-lg text-xl font-extrabold leading-tight tracking-tight sm:text-3xl">{b.title}</p>
                  {b.subtitle && <p className="pretty mt-1.5 max-w-md text-sm font-medium text-white/85 sm:text-base">{b.subtitle}</p>}
                  {b.linkUrl && (
                    <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-extrabold text-onaccent sm:text-sm">
                      Explore <IconArrow width={14} height={14} />
                    </span>
                  )}
                </div>
              </>
            );
            const cls = "relative block aspect-[16/10] w-full shrink-0 sm:aspect-[21/8]";
            return b.linkUrl ? (
              b.linkUrl.startsWith("/") ? (
                <Link key={b.id} href={b.linkUrl} className={cls}>{inner}</Link>
              ) : (
                <a key={b.id} href={b.linkUrl} target="_blank" rel="noreferrer" className={cls}>{inner}</a>
              )
            ) : (
              <div key={b.id} className={cls}>{inner}</div>
            );
          })}
        </div>

        {banners.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5" role="tablist" aria-label="Banner slides">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show banner ${i + 1}: ${b.title}`}
                onClick={() => go(i)}
                className={`h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
