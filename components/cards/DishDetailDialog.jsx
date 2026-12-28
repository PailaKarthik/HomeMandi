"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { useCart } from "@/providers/CartProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR, formatDateTime } from "@/lib/domain/format";
import Stars from "@/components/ui/Stars";
import PlateLoader from "@/components/ui/PlateLoader";
import { IconArrow, IconCheck, IconClock, IconPin, IconPlus, IconShield, IconX } from "@/components/ui/icons";
import LoadMoreButton from "@/components/ui/LoadMoreButton";

/**
 * Mandi (dish) detail dialog — opens when a dish card is tapped.
 * Shows the dish, its kitchen (with link), the live dish rating
 * (average + count + distribution), verified reviews, and a review
 * form for customers who actually received the dish. Reviews load
 * only when the dialog opens, keeping listing pages light.
 */
export default function DishDetailDialog({ dish, onClose }) {
  const { user } = useAuth();
  const { addDish, lastAddedId } = useCart();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const justAdded = lastAddedId === dish.id;

  const load = useCallback(async () => {
    try {
      setData(await apiFetch(`/api/dishes/${dish.id}/reviews`));
    } catch (err) {
      setError(err.message);
    }
  }, [dish.id]);

  useEffect(() => {
    load();
  }, [load, user?.id]);

  useEffect(() => {
    if (data?.myReview && !editing) {
      setRating(data.myReview.rating);
      setBody(data.myReview.body);
    }
  }, [data, editing]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError("Pick a star rating first.");
    if (!body.trim()) return setError("Write a few words about this dish.");
    setBusy(true); setError("");
    try {
      await apiFetch(`/api/dishes/${dish.id}/reviews`, { method: "POST", body: { rating, body: body.trim() } });
      setEditing(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (review) => {
    setBusy(true); setError("");
    try {
      await apiFetch(`/api/dish-reviews/${review.id}`, { method: "DELETE" });
      if (review.isMine) { setRating(0); setBody(""); setEditing(false); }
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const loadMoreReviews = async () => {
    if (!data?.nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await apiFetch(`/api/dishes/${dish.id}/reviews?cursor=${encodeURIComponent(data.nextCursor)}&limit=10`);
      setData((prev) => (prev ? {
        ...prev,
        reviews: [...(prev.reviews || []), ...(page.reviews || []).filter((r) => !(prev.reviews || []).some((x) => x.id === r.id))],
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
      } : prev));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  const live = data?.dish;
  const summary = data?.summary;
  const reviews = data?.reviews || [];
  const canReview = data?.canReview;
  const myReview = data?.myReview;
  const showForm = canReview || (myReview && editing);
  const kitchenRating = live?.restaurantRating ?? dish.restaurantRating ?? 0;
  const kitchenReviews = live?.restaurantReviews ?? dish.restaurantReviews ?? 0;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${dish.name} details`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-ink/10 bg-surface shadow-lift sm:rounded-[24px]"
      >
        {/* photo */}
        <div className="relative aspect-[16/9] overflow-hidden bg-surface">
          <Image src={dish.image} alt={dish.name} fill sizes="(max-width: 640px) 100vw, 512px" className="object-cover" priority />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dish details"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-black/55 text-white transition-colors hover:bg-accent"
          >
            <IconX width={17} height={17} />
          </button>
          <span className="absolute left-3 top-3 grid h-6 w-6 place-items-center rounded-[5px] bg-white/90" aria-label={dish.veg ? "Vegetarian" : "Non-vegetarian"}>
            <span className={`grid h-4 w-4 place-items-center rounded-[3px] border ${dish.veg ? "border-green-600" : "border-red-500"}`}>
              <span className={`h-2 w-2 rounded-full ${dish.veg ? "bg-green-600" : "bg-red-500"}`} />
            </span>
          </span>
        </div>

        <div className="p-5 sm:p-6">
          {/* dish facts */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">{dish.tag}</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight">{dish.name}</h2>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-soft">
                <span className="inline-flex items-center gap-1"><IconClock width={13} height={13} /> {dish.time}</span>
                <span>{dish.serves}</span>
                <span>{dish.veg ? "Vegetarian" : "Non-veg"}</span>
              </p>
            </div>
            <p className="shrink-0 text-lg font-extrabold">{formatINR(dish.price)}</p>
          </div>
          <p className="pretty mt-3 text-sm leading-relaxed text-soft">{dish.desc}</p>

          {/* kitchen */}
          {dish.restaurantSlug && (
            <div className="mt-5 overflow-hidden rounded-[18px] border border-ink/10 bg-card">
              <div className="flex items-center gap-3 p-3.5">
                {dish.restaurantImage && (
                  <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-surface">
                    <Image src={dish.restaurantImage} alt={dish.restaurantName} fill sizes="48px" className="object-cover" />
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-extrabold">{dish.restaurantName}</span>
                  <span className="block truncate text-[11px] font-semibold text-soft">
                    {dish.restaurantCuisine} · {dish.restaurantArea}, {dish.restaurantCity}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] font-bold text-soft">
                    <span className="inline-flex items-center gap-1">
                      <span className="text-amber-500">★</span> {Number(kitchenRating).toFixed(1)}
                      {kitchenReviews > 0 ? ` (${kitchenReviews.toLocaleString("en-IN")} reviews)` : ""}
                    </span>
                    {dish.restaurantMinOrder != null && <span>Min {formatINR(dish.restaurantMinOrder)}</span>}
                    {dish.restaurantDelivery && <span>{dish.restaurantDelivery}</span>}
                  </span>
                </span>
                <Link
                  href={`/restaurants/${dish.restaurantSlug}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ink/20 px-3 py-1.5 text-[11px] font-extrabold transition-colors hover:border-accent hover:text-accent"
                >
                  Kitchen <IconArrow width={12} height={12} />
                </Link>
              </div>
            </div>
          )}

          {/* add to cart */}
          <button
            type="button"
            onClick={() => addDish(dish)}
            aria-label={`Add ${dish.name} to cart`}
            className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full py-3.5 text-sm font-extrabold transition-colors ${justAdded ? "bg-accent text-onaccent" : "bg-ink text-canvas hover:bg-accent hover:text-onaccent"}`}
          >
            {justAdded ? <IconCheck width={16} height={16} /> : <IconPlus width={16} height={16} />}
            {justAdded ? "Added to cart" : `Add to cart · ${formatINR(dish.price)}`}
          </button>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{error}</p>
          )}

          {/* dish rating + reviews */}
          <h3 className="mt-7 text-base font-extrabold tracking-tight">Ratings &amp; reviews</h3>
          {!data ? (
            <div className="flex justify-center py-8"><PlateLoader className="h-14 w-14" /></div>
          ) : (
            <>
              <div className="mt-3 rounded-[18px] border border-ink/10 bg-card p-4">
                <div className="flex items-center gap-4">
                  <div className="shrink-0 text-center">
                    <p className="font-display text-4xl font-semibold italic text-accent">
                      {summary.count > 0 ? summary.average.toFixed(1) : "—"}
                    </p>
                    <Stars value={summary.average} size={13} className="mt-1 justify-center" />
                    <p className="mt-1 text-[11px] font-semibold text-soft">
                      {summary.count} dish review{summary.count === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    {[5, 4, 3, 2, 1].map((star) => {
                      const n = summary.distribution[star] || 0;
                      const pct = summary.count > 0 ? Math.round((n / summary.count) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-2 text-[11px] font-bold text-soft">
                          <span className="w-3 tabular-nums">{star}</span>
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink/10">
                            <span className="block h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                          </span>
                          <span className="w-6 text-right tabular-nums">{n}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                {summary.count === 0 && (
                  <p className="mt-3 text-xs font-medium text-soft">
                    No reviews for this dish yet — its rating currently shows the kitchen rating ({Number(kitchenRating).toFixed(1)}).
                  </p>
                )}
              </div>

              {showForm && (
                <form onSubmit={submit} className="mt-3 rounded-[18px] border border-ink/10 bg-card p-4">
                  <p className="text-sm font-extrabold">{myReview && !editing ? "Your review" : editing ? "Edit your review" : "Review this dish"}</p>
                  {myReview && !editing ? (
                    <div className="mt-2">
                      <Stars value={myReview.rating} />
                      <p className="pretty mt-2 text-sm font-medium text-soft">{myReview.body}</p>
                      <div className="mt-3 flex gap-2">
                        <button type="button" onClick={() => setEditing(true)} className="rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent">Edit</button>
                        <button type="button" disabled={busy} onClick={() => remove(myReview)} className="rounded-full border border-red-500/40 px-3.5 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50 dark:text-red-400">Delete</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Your rating for this dish">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n} type="button" role="radio" aria-checked={rating === n}
                            aria-label={`${n} star${n === 1 ? "" : "s"}`}
                            onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)}
                            onClick={() => setRating(n)}
                            className={`transition-transform hover:scale-110 ${(hover || rating) >= n ? "text-amber-500" : "text-ink/25"}`}
                          >
                            ★
                          </button>
                        ))}
                        <span className="ml-2 text-sm font-bold text-soft">{(hover || rating) > 0 ? `${hover || rating}/5` : ""}</span>
                      </div>
                      <label className="sr-only" htmlFor="dish-review-body">Your review</label>
                      <textarea
                        id="dish-review-body" value={body} onChange={(e) => setBody(e.target.value.slice(0, 500))} rows={3}
                        placeholder="How was this dish? Reviews come from delivered orders only."
                        className="mt-3 w-full resize-none rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent"
                      />
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-soft">{body.length}/500</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-accent"><IconShield width={13} height={13} /> Verified purchase</span>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button type="submit" disabled={busy} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent disabled:opacity-50">
                          {editing ? "Save review" : "Post review"}
                        </button>
                        {editing && (
                          <button type="button" onClick={() => { setEditing(false); if (myReview) { setRating(myReview.rating); setBody(myReview.body); } }} className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold transition-colors hover:border-accent hover:text-accent">Cancel</button>
                        )}
                      </div>
                    </>
                  )}
                </form>
              )}

              {!user && (
                <p className="mt-3 rounded-[18px] border border-dashed border-ink/20 bg-card p-4 text-sm font-semibold text-soft">
                  <Link href="/login" className="font-bold text-accent hover:underline">Log in</Link> and order this dish — a review unlocks after delivery.
                </p>
              )}
              {user?.role === "customer" && !canReview && !myReview && (
                <p className="mt-3 rounded-[18px] border border-dashed border-ink/20 bg-card p-4 text-sm font-semibold text-soft">
                  Order this dish and get it delivered to unlock a review.
                </p>
              )}

              <ul className="mt-3 space-y-2.5">
                {reviews.length === 0 && (
                  <li className="rounded-[18px] border border-dashed border-ink/20 bg-card p-4 text-sm font-semibold text-soft">
                    No reviews for this dish yet.
                  </li>
                )}
                {reviews.map((r) => (
                  <li key={r.id} className="rounded-[18px] border border-ink/10 bg-card p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-[11px] font-extrabold text-onaccent" aria-hidden>
                        {(r.userName || "G").charAt(0).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-bold">{r.userName}{r.isMine ? " (you)" : ""}</span>
                        <span className="block text-[10px] font-semibold text-soft">{formatDateTime(r.createdAt)}</span>
                      </span>
                      <Stars value={r.rating} size={12} />
                      {r.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-accent">
                          <IconShield width={11} height={11} /> Verified order
                        </span>
                      )}
                      {(r.isMine || user?.role === "admin") && (
                        <button type="button" disabled={busy} onClick={() => remove(r)} aria-label={`Delete review by ${r.userName}`} className="text-[11px] font-bold text-soft underline-offset-4 transition-colors hover:text-red-500 hover:underline disabled:opacity-50">Delete</button>
                      )}
                    </div>
                    <p className="pretty mt-2 text-sm font-medium leading-relaxed text-ink/85">{r.body}</p>
                  </li>
                ))}
              </ul>

              <LoadMoreButton hasMore={data?.hasMore} loading={loadingMore} onLoad={loadMoreReviews} label="Load more reviews" />
            </>
          )}

          <p className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold text-soft">
            <IconPin width={12} height={12} className="text-accent" />
            From {dish.restaurantName} · {dish.restaurantArea ? `${dish.restaurantArea}, ` : ""}{dish.restaurantCity}
          </p>
        </div>
      </div>
    </div>
  );
}
