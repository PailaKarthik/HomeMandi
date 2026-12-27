"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { IconArrow, IconChevronLeft, IconChevronRight } from "@/components/ui/icons";

const AUTO_MS = 5000;

/**
 * Home banner carousel — admin-managed banners.
 *
 * Circular looping: the first slide is cloned after the last one, so
 * advancing past the end (auto-rotate, arrow, or swipe) glides forward
 * onto the clone and then snaps back to slide 1 with no visible jump —
 * the strip never rewinds backwards. Going backwards from slide 1
 * snaps to the clone first, then glides to the last slide.
 *
 * Prev/next arrow buttons show on laptop/desktop (sm+); mobile uses
 * swipe + dots. Auto-rotate pauses on hover/touch/focus and when the
 * tab is hidden.
 */
export default function BannerCarousel({ banners }) {
  const count = banners?.length || 0;
  const [pos, setPos] = useState(0); // 0..count (count = position of the clone)
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);
  const touchX = useRef(null);

  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Snap without animation, then re-enable the transition next frame so
  // the following move animates again.
  const snapTo = (next) => {
    setAnimate(false);
    setPos(next);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setAnimate(true))
    );
  };

  const move = (dir) => {
    if (count < 2) return;
    if (dir > 0) {
      if (pos >= count) snapTo(0);
      else { setAnimate(true); setPos(pos + 1); }
    } else {
      if (pos <= 0) {
        snapTo(count); // clone looks identical to slide 1
        // Wait one extra frame past snapTo's own re-enable so the snapped
        // position has painted before the glide to the last slide starts.
        requestAnimationFrame(() =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => { setAnimate(true); setPos(count - 1); })
          )
        );
      } else { setAnimate(true); setPos(pos - 1); }
    }
  };

  const logical = count ? pos % count : 0;

  const goTo = (i) => {
    if (i === logical) return;
    if (pos === count && i === 0) { snapTo(0); return; }
    setAnimate(true);
    setPos(i);
  };

  useEffect(() => {
    if (paused || tabHidden || count < 2) return;
    const t = setInterval(() => move(1), AUTO_MS);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos, paused, tabHidden, count]);

  if (!count) return null;

  const display = count > 1 ? [...banners, banners[0]] : banners;
  const arrowBtn =
    "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-white shadow-lift transition-all hover:bg-accent hover:text-onaccent active:scale-95 sm:grid";

  return (
    <section aria-label="Offers and highlights" className="shell mt-1">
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
          if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
          touchX.current = null;
          setPaused(false);
        }}
      >
        <div
          className="flex"
          style={{
            transform: `translateX(-${pos * 100}%)`,
            transition: animate ? "transform 500ms ease-out" : "none",
          }}
          onTransitionEnd={(e) => {
            if (e.propertyName !== "transform") return;
            if (pos === count) snapTo(0); // landed on clone → jump home invisibly
          }}
        >
          {display.map((b, i) => {
            const isClone = count > 1 && i === count;
            const inner = (
              <>
                {/* plain img: banner sources include data: uploads + external URLs */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.imageUrl} alt={isClone ? "" : b.title} className="absolute inset-0 h-full w-full object-cover" />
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
            if (isClone) {
              return (
                <div key={`clone-${b.id}`} className={`${cls} pointer-events-none`} aria-hidden="true" inert>
                  {inner}
                </div>
              );
            }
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

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous banner"
              onClick={() => move(-1)}
              className={`${arrowBtn} left-3`}
            >
              <IconChevronLeft width={20} height={20} />
            </button>
            <button
              type="button"
              aria-label="Next banner"
              onClick={() => move(1)}
              className={`${arrowBtn} right-3`}
            >
              <IconChevronRight width={20} height={20} />
            </button>

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5" role="tablist" aria-label="Banner slides">
              {banners.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={i === logical}
                  aria-label={`Show banner ${i + 1}: ${b.title}`}
                  onClick={() => goTo(i)}
                  className={`h-2 rounded-full transition-all ${i === logical ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
