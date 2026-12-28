"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { apiFetch } from "@/lib/client/api-client";
import { formatDateTime } from "@/lib/domain/format";
import { IconStar, IconShield } from "@/components/ui/icons";
import PlateLoader from "@/components/ui/PlateLoader";
import LoadMoreButton from "@/components/ui/LoadMoreButton";

function Stars({ value, size = 16 }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={n <= value ? "text-amber-500" : "text-ink/20"}>
          <IconStar width={size} height={size} />
        </span>
      ))}
    </span>
  );
}

export default function ReviewSection({ slug }) {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState("");
  const [editing, setEditing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await apiFetch(`/api/restaurants/${slug}/reviews`));
    } catch (err) {
      setError(err.message);
    }
  }, [slug]);

  useEffect(() => {
    load();
  }, [load, user?.id]);

  useEffect(() => {
    if (data?.myReview && !editing) {
      setRating(data.myReview.rating);
      setBody(data.myReview.body);
    }
  }, [data, editing]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError("Pick a star rating first.");
    if (!body.trim()) return setError("Write a few words about your meal.");
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/api/restaurants/${slug}/reviews`, { method: "POST", body: { rating, body: body.trim() } });
      setEditing(false);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (review) => {
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/api/reviews/${review.id}`, { method: "DELETE" });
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
      const page = await apiFetch(`/api/restaurants/${slug}/reviews?cursor=${encodeURIComponent(data.nextCursor)}&limit=10`);
      setData((prev) => (prev ? {
        ...prev,
        reviews: [...prev.reviews, ...(page.reviews || []).filter((r) => !prev.reviews.some((x) => x.id === r.id))],
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
      } : prev));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingMore(false);
    }
  };

  if (!data) {
    return (
      <section className="mt-16 flex justify-center" aria-label="Reviews loading">
        <PlateLoader className="h-16 w-16" />
      </section>
    );
  }

  const { summary, reviews, canReview, myReview } = data;
  const showForm = canReview || (myReview && editing);

  return (
    <section aria-label="Customer reviews" className="mt-16">
      <p className="eyebrow"><span aria-hidden className="h-px w-8 bg-accent" /> Customer reviews</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
        Word from the <em className="font-display font-medium italic text-accent">table</em>
      </h2>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-7 grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Summary */}
        <div className="h-fit rounded-[20px] border border-ink/10 bg-card p-6">
          <p className="font-display text-5xl font-semibold italic text-accent">
            {summary.count > 0 ? summary.average.toFixed(1) : "—"}
          </p>
          <div className="mt-2"><Stars value={Math.round(summary.average)} size={18} /></div>
          <p className="mt-2 text-sm font-semibold text-soft">
            {summary.count} verified review{summary.count === 1 ? "" : "s"}
          </p>
          <div className="mt-4 space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const n = summary.distribution[star] || 0;
              const pct = summary.count > 0 ? Math.round((n / summary.count) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-2 text-xs font-bold text-soft">
                  <span className="w-3">{star}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-ink/10">
                    <span className="block h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-8 text-right tabular-nums">{n}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="min-w-0">
          {/* Write / edit form */}
          {showForm && (
            <form onSubmit={submit} className="rounded-[20px] border border-ink/10 bg-card p-5 sm:p-6">
              <h3 className="font-extrabold tracking-tight">{myReview && !editing ? "Your review" : editing ? "Edit your review" : "Review this kitchen"}</h3>
              {myReview && !editing ? (
                <div className="mt-3">
                  <Stars value={myReview.rating} />
                  <p className="pretty mt-2 text-sm font-medium text-soft">{myReview.body}</p>
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => setEditing(true)} className="rounded-full border border-ink/20 px-3.5 py-1.5 text-xs font-bold transition-colors hover:border-accent hover:text-accent">Edit</button>
                    <button type="button" disabled={busy} onClick={() => remove(myReview)} className="rounded-full border border-red-500/40 px-3.5 py-1.5 text-xs font-bold text-red-600 transition-colors hover:bg-red-500 hover:text-white disabled:opacity-50 dark:text-red-400">Delete</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Your rating">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        role="radio"
                        aria-checked={rating === n}
                        aria-label={`${n} star${n === 1 ? "" : "s"}`}
                        onMouseEnter={() => setHover(n)}
                        onMouseLeave={() => setHover(0)}
                        onClick={() => setRating(n)}
                        className={`transition-transform hover:scale-110 ${(hover || rating) >= n ? "text-amber-500" : "text-ink/25"}`}
                      >
                        <IconStar width={28} height={28} />
                      </button>
                    ))}
                    <span className="ml-2 text-sm font-bold text-soft">{(hover || rating) > 0 ? `${hover || rating}/5` : ""}</span>
                  </div>
                  <label className="sr-only" htmlFor="review-body">Your review</label>
                  <textarea
                    id="review-body"
                    value={body}
                    onChange={(e) => setBody(e.target.value.slice(0, 500))}
                    rows={4}
                    placeholder="How was the mandi? Text reviews from verified orders only."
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
                      <button type="button" onClick={() => { setEditing(false); if (myReview) { setRating(myReview.rating); setBody(myReview.body); } }} className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold transition-colors hover:border-accent hover:text-accent">
                        Cancel
                      </button>
                    )}
                  </div>
                </>
              )}
            </form>
          )}

          {!user && (
            <p className="rounded-[20px] border border-dashed border-ink/20 bg-card p-5 text-sm font-semibold text-soft">
              <Link href="/login" className="font-bold text-accent hover:underline">Log in</Link> and order from this kitchen — reviews unlock after a completed delivery.
            </p>
          )}
          {user?.role === "customer" && !canReview && !myReview && (
            <p className="rounded-[20px] border border-dashed border-ink/20 bg-card p-5 text-sm font-semibold text-soft">
              Reviews unlock after your first completed delivery from this kitchen.
            </p>
          )}

          {/* List */}
          <ul className="mt-6 space-y-3">
            {reviews.length === 0 && (
              <li className="rounded-[20px] border border-dashed border-ink/20 bg-card p-6 text-sm font-semibold text-soft">
                No reviews yet. Be the first to write one.
              </li>
            )}
            {reviews.map((r) => (
              <li key={r.id} className="rounded-[20px] border border-ink/10 bg-card p-5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent text-xs font-extrabold text-onaccent" aria-hidden>
                    {(r.userName || "G").charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{r.userName}{r.isMine ? " (you)" : ""}</span>
                    <span className="block text-[11px] font-semibold text-soft">{formatDateTime(r.createdAt)}</span>
                  </span>
                  <Stars value={r.rating} />
                  {r.verifiedPurchase && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">
                      <IconShield width={12} height={12} /> Verified order
                    </span>
                  )}
                  {(r.isMine || user?.role === "admin") && (
                    <button type="button" disabled={busy} onClick={() => remove(r)} aria-label={`Delete review by ${r.userName}`} className="text-xs font-bold text-soft underline-offset-4 transition-colors hover:text-red-500 hover:underline disabled:opacity-50">
                      Delete
                    </button>
                  )}
                </div>
                <p className="pretty mt-2.5 text-sm font-medium leading-relaxed text-ink/85">{r.body}</p>
              </li>
            ))}
          </ul>

          <LoadMoreButton hasMore={data.hasMore} loading={loadingMore} onLoad={loadMoreReviews} label="Load more reviews" />
        </div>
      </div>
    </section>
  );
}
