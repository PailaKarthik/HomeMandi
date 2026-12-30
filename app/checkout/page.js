
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/providers/CartProvider";
import { useAuth } from "@/providers/AuthProvider";
import PlateLoader from "@/components/ui/PlateLoader";
import AddressSection from "@/components/checkout/AddressSection";
import CouponField from "@/components/checkout/CouponField";
import BackButton from "@/components/ui/BackButton";
import AccessDenied from "@/components/ui/AccessDenied";
import { apiFetch } from "@/lib/client/api-client";
import { formatINR } from "@/lib/domain/format";
import { priceOrder, THALI_DEPOSIT } from "@/lib/domain/pricing";
import { hasRole } from "@/lib/domain/roles";
import {
  IconArrow,
  IconCheck,
  IconMinus,
  IconPlus,
  IconShield,
} from "@/components/ui/icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";

const PAYMENT_METHODS = [
  { id: "upi", title: "UPI", desc: "Demo payment. No amount is charged." },
  { id: "card", title: "Card", desc: "Demo payment. Do not enter a real card number." },
  { id: "cod", title: "Cash on delivery", desc: "Pay when your order is delivered." },
];

const METHOD_LABEL = {
  upi: "UPI",
  card: "Card",
  cod: "Cash on delivery",
};

export default function CheckoutPage() {
  const { items, subtotal, setQty, clear, addDish } = useCart();
  const { user, ready } = useAuth();

  // Local-only checkout preview. It never runs in production.
  const [previewMode, setPreviewMode] = useState(false);
  const previewSeeded = useRef(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;

    const params = new URLSearchParams(window.location.search);
    setPreviewMode(params.get("previewCart") === "1");
  }, []);

  useEffect(() => {
    if (!previewMode || previewSeeded.current || items.length > 0) return;

    previewSeeded.current = true;

    const restaurantId = "preview-restaurant-1";
    const restaurantName = "Home Mandi Preview Kitchen";

    addDish({
      id: "preview-chicken-mandi",
      name: "Chicken Mandi",
      price: 249,
      image: "/images/menu/chicken-mandi.webp",
      restaurantId,
      restaurantName,
    });

    addDish({
      id: "preview-mutton-mandi",
      name: "Mutton Mandi",
      price: 299,
      image: "/images/menu/mutton-mandi.webp",
      restaurantId,
      restaurantName,
    });
  }, [previewMode, items.length, addDish]);

  const [selectedAddress, setSelectedAddress] = useState(null);
  const [cityOptions, setCityOptions] = useState([]);
  const [method, setMethod] = useState("upi");
  const [upiId, setUpiId] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [error, setError] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [coupon, setCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState(null);

  // Optional refundable steel thali deposit.
  const [includeDeposit, setIncludeDeposit] = useState(false);

  // Free-delivery reward eligibility comes from the server.
  const [freeDeliveryAvailable, setFreeDeliveryAvailable] = useState(false);
  const [completedCheckouts, setCompletedCheckouts] = useState(0);
  const [rewardLoading, setRewardLoading] = useState(false);

  // City suggestions come from live kitchens.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await apiFetch("/api/restaurants");

        if (!cancelled) {
          const cities = [
            ...new Set(
              (data.restaurants || [])
                .map((restaurant) => restaurant.city)
                .filter(Boolean)
            ),
          ];

          setCityOptions(cities);
        }
      } catch {
        // Suggestions are optional.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch reward eligibility for the logged-in customer.
  useEffect(() => {
    let cancelled = false;

    if (!ready || !user || !hasRole(user, "customer")) {
      setFreeDeliveryAvailable(false);
      setCompletedCheckouts(0);
      setRewardLoading(false);
      return;
    }

    setRewardLoading(true);

    (async () => {
      try {
        const data = await apiFetch("/api/orders?limit=1");

        if (!cancelled) {
          setFreeDeliveryAvailable(
            Boolean(data.freeDeliveryAvailable)
          );
          setCompletedCheckouts(
            Number(data.completedCheckouts || 0)
          );
        }
      } catch {
        if (!cancelled) {
          setFreeDeliveryAvailable(false);
        }
      } finally {
        if (!cancelled) {
          setRewardLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  // Available coupons.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const data = await apiFetch("/api/coupons");

        if (!cancelled) {
          setAvailableCoupons(data.coupons || []);
        }
      } catch {
        // Manual coupon entry can still be used.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Preview uses the same pricing function as the server.
  // A free-delivery reward applies to all restaurant orders
  // belonging to this checkout.
  const totals = useMemo(() => {
    if (items.length === 0) {
      return {
        discount: 0,
        delivery: 0,
        gst: 0,
        deposit: 0,
        total: 0,
      };
    }

    const groups = new Map();

    for (const item of items) {
      const key = item.restaurantId || "__single";

      groups.set(
        key,
        (groups.get(key) || 0) + item.price * item.qty
      );
    }

    const groupSubtotals = [...groups.values()];
    const largest = Math.max(...groupSubtotals);

    let discount = 0;
    let gst = 0;
    let delivery = 0;
    let deposit = 0;
    let total = 0;
    let allocated = false;

    for (const groupSubtotal of groupSubtotals) {
      const currentDiscount =
        coupon && !allocated && groupSubtotal === largest
          ? Math.min(coupon.discount, groupSubtotal)
          : 0;

      if (currentDiscount) allocated = true;

      const priced = priceOrder(
        groupSubtotal,
        currentDiscount,
        includeDeposit,
        freeDeliveryAvailable
      );

      discount += priced.discount;
      gst += priced.gst;
      delivery += priced.delivery;
      deposit += priced.deposit;
      total += priced.total;
    }

    return {
      discount,
      delivery,
      gst,
      deposit,
      total,
    };
  }, [
    items,
    coupon,
    includeDeposit,
    freeDeliveryAvailable,
  ]);

  const applyCoupon = async (codeArg) => {
    const code = (codeArg ?? couponCode).trim().toUpperCase();

    if (!code) {
      return setCouponMsg("Enter a coupon code first.");
    }

    setCouponMsg("Checking…");

    try {
      const data = await apiFetch("/api/coupons/validate", {
        method: "POST",
        body: { code, subtotal },
      });

      setCoupon(data);
      setCouponMsg(`Applied — you save ${formatINR(data.discount)}.`);
    } catch (err) {
      setCoupon(null);
      setCouponMsg(err.message);
    }
  };

  const placeOrder = async () => {
    if (previewMode) {
      return setError("This is a local preview. Real order placement is disabled.");
    }

    if (!user) {
      return setError("Please log in or register before placing your order.");
    }

    if (!selectedAddress) {
      return setError("Please choose or add a delivery address first.");
    }

    // Demo payment: no real amount is charged.
    if (method === "upi" && upiId.trim().length === 0) {
      return setError("Enter any UPI id (demo — nothing is charged).");
    }

    if (method === "card") {
      if (cardNumber.trim().length === 0) {
        return setError("Enter any card number (demo only — never a real card).");
      }

      if (expiry.trim().length === 0) {
        return setError("Enter any expiry (demo — anything works).");
      }

      if (cvv.trim().length === 0) {
        return setError("Enter any CVV (demo — anything works).");
      }
    }

    setError("");
    setProcessing(true);

    const snapshotItems = items.map((item) => ({ ...item }));

    try {
      const addressSnapshot = {
        name: selectedAddress.name,
        phone: selectedAddress.phone,
        address: [
          selectedAddress.addressLine,
          selectedAddress.landmark,
          selectedAddress.pincode
            ? `- ${selectedAddress.pincode}`
            : "",
        ]
          .filter(Boolean)
          .join(", "),
        city: selectedAddress.city,
      };

      const data = await apiFetch("/api/orders", {
        method: "POST",
        body: {
          items: items.map((item) => ({
            id: item.id,
            qty: item.qty,
          })),
          address: addressSnapshot,
          addressId: selectedAddress.id,
          paymentMethod: method,
          couponCode: coupon?.code || undefined,
          includeDeposit,
        },
      });

      const orders = data.orders || [];

      const rewardApplied = orders.some(
        (order) => order.freeDeliveryReward
      );

      const order = {
        id:
          orders.length > 1
            ? `${orders[0].publicId} +${orders.length - 1} more`
            : orders[0]?.publicId,
        orders,
        items: snapshotItems,
        deposit: orders.reduce(
          (sum, order) => sum + Number(order.deposit || 0),
          0
        ),
        total: orders.reduce(
          (sum, order) => sum + Number(order.total || 0),
          0
        ),
        freeDeliveryReward: rewardApplied,
        paymentMethod: METHOD_LABEL[method],
        address: addressSnapshot,
      };

      clear();
      setPlaced(order);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (err) {
      setError(
        err.message || "Could not place your order. Please try again."
      );
    } finally {
      setProcessing(false);
    }
  };

  if (!ready) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center pt-[70px]">
        <PlateLoader className="h-28 w-28" />
      </div>
    );
  }

  // Staff accounts must not use customer checkout.
  if (user && !hasRole(user, "customer")) {
    return <AccessDenied requiredRole="customer" />;
  }

  if (placed) {
    return (
      <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
        <div className="anim-fade-up mx-auto max-w-xl text-center">
          <span className="anim-pop mx-auto grid h-20 w-20 place-items-center rounded-full bg-accent/15 text-accent">
            <IconCheck width={36} height={36} />
          </span>

          <h1 className="balance mt-7 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Order placed!
          </h1>

          <p className="pretty mx-auto mt-4 max-w-md text-base leading-relaxed text-soft">
            Order{" "}
            <span className="font-bold text-ink">{placed.id}</span> is
            being prepared for {placed.address.city}, arriving hot within
            about 35 minutes.
          </p>

          {placed.freeDeliveryReward && (
            <div className="mx-auto mt-5 max-w-sm rounded-2xl border border-accent/30 bg-accent/5 p-4 text-sm">
              <p className="font-extrabold text-ink">
                <IconCheck
                  width={16}
                  height={16}
                  className="mr-1 inline text-accent"
                />
                Free delivery reward applied!
              </p>
              <p className="mt-1 text-soft">
                You unlocked free delivery on this checkout.
              </p>
            </div>
          )}

          <div className="mx-auto mt-8 max-w-sm space-y-2 rounded-[20px] border border-ink/10 bg-card p-6 text-left text-sm">
            <div className="flex justify-between">
              <span className="font-semibold text-soft">Payment</span>
              <span className="font-bold">{placed.paymentMethod} (demo)</span>
            </div>

            <div className="flex justify-between">
              <span className="font-semibold text-soft">Items</span>
              <span className="font-bold">
                {placed.items.reduce((sum, item) => sum + item.qty, 0)}
              </span>
            </div>

            {placed.deposit > 0 && (
              <div className="flex justify-between">
                <span className="font-semibold text-soft">
                  Steel thali deposit
                </span>
                <span className="font-bold">
                  {formatINR(placed.deposit)} Refundable
                </span>
              </div>
            )}

            <div className="flex justify-between border-t border-ink/10 pt-2.5 text-base">
              <span className="font-bold">Total</span>
              <span className="font-extrabold">
                {formatINR(placed.total)}
              </span>
            </div>
          </div>

          <div className="mt-9 flex flex-wrap justify-center gap-3.5">
            <Link
              href="/orders"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
            >
              Track your order <IconArrow width={16} height={16} />
            </Link>

            <Link
              href="/mandis"
              className="inline-flex items-center rounded-full border border-ink/20 px-6 py-3.5 text-sm font-bold transition-colors hover:border-accent/60 hover:text-accent"
            >
              Browse more mandis
            </Link>
          </div>

          <p className="mt-5 text-xs font-semibold text-soft">
            Demo checkout — no payment was taken.
          </p>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
        <div className="mx-auto max-w-md rounded-[24px] border border-ink/10 bg-card p-8 text-center sm:p-10">
          <PlateLoader className="mx-auto h-24 w-24" />

          <h1 className="mt-6 text-3xl font-extrabold tracking-tight">
            Your cart is empty
          </h1>

          <p className="pretty mt-3 text-sm leading-relaxed text-soft">
            Add some food to your cart first — you can checkout from here afterwards.
          </p>

          <Link
            href="/mandis"
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
          >
            Browse mandis <IconArrow width={16} height={16} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-3">
          <BackButton fallback="/mandis" />
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Checkout
          </h1>
        </div>

        {previewMode && (
        <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 text-sm font-semibold text-ink">
          Local preview mode: sample dishes are loaded. Order placement is disabled.
        </div>
      )}

      <div className="mt-6 flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Guest login card — fills the left column. */}
          {!user && (
            <section className="order-2 rounded-[20px] border border-ink/10 bg-card p-6 sm:p-7 lg:col-start-1 lg:row-start-1 lg:row-span-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
                Almost there
              </p>

              <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
                Welcome to Home Mandi!
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-soft">
                Your cart is ready. Log in or create an account to add your
                delivery address and complete your order.
              </p>

              <div className="mt-7 rounded-2xl border border-ink/10 bg-surface p-4">
                <h3 className="text-sm font-extrabold">
                  Already have an account?
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-soft">
                  Sign in to continue with your checkout.
                </p>

                <Link
                  href="/login?next=%2Fcheckout"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
                >
                  Log in <IconArrow width={15} height={15} />
                </Link>
              </div>

              <div className="mt-4 rounded-2xl border border-ink/10 bg-surface p-4">
                <h3 className="text-sm font-extrabold">
                  New to Home Mandi?
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-soft">
                  Create your account and enjoy ordering from your favourite
                  mandis.
                </p>

                <Link
                  href="/register?next=%2Fcheckout"
                  className="mt-4 flex w-full items-center justify-center rounded-full border border-ink/20 px-5 py-3 text-sm font-bold transition-colors hover:border-accent/60 hover:text-accent"
                >
                  Create an account
                </Link>
              </div>

              <p className="mt-5 text-xs font-medium leading-relaxed text-soft">
                You can browse and manage your cart without logging in.
                Sign-in is required only to place your order.
              </p>
            </section>
          )}

          {/* Delivery address — only authenticated customers need this section. */}
          {user && (
            <div className="order-2 rounded-[20px] border border-ink/10 bg-card p-6 sm:p-7 lg:col-start-1 lg:row-start-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
                Step 01
              </p>

              <h2 className="mt-1.5 text-xl font-bold tracking-tight">
                Delivery address
              </h2>

              <div className="mt-5">
                <AddressSection
                  user={user}
                  cityOptions={cityOptions}
                  selectedId={selectedAddress?.id}
                  onSelect={setSelectedAddress}
                />
              </div>
            </div>
          )}

          {/* Payment — shown only to authenticated customers. */}
          {user && (
            <div className="order-3 rounded-[20px] border border-ink/10 bg-card p-6 sm:p-7 lg:col-start-1 lg:row-start-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent">
                Step 02
              </p>

              <h2 className="mt-1.5 text-xl font-bold tracking-tight">
                Payment{" "}
                <span className="ml-2 align-middle text-[11px] font-bold uppercase tracking-[0.14em] text-soft">
                  (demo)
                </span>
              </h2>

              <div className="mt-6 space-y-3">
                {PAYMENT_METHODS.map((paymentMethod) => {
                  const selected = method === paymentMethod.id;

                  return (
                    <div
                      key={paymentMethod.id}
                      className={`rounded-2xl border p-4 transition-colors ${
                        selected
                          ? "border-accent/60 bg-accent/5"
                          : "border-ink/10 hover:border-ink/30"
                      }`}
                    >
                      <label className="flex cursor-pointer items-start gap-3">
                        <input
                          type="radio"
                          name="pay-method"
                          checked={selected}
                          onChange={() => setMethod(paymentMethod.id)}
                          className="mt-1 h-4 w-4 shrink-0 accent-amber-600"
                        />

                        <span className="min-w-0">
                          <span className="block text-sm font-bold">
                            {paymentMethod.title}
                          </span>

                          <span className="pretty mt-0.5 block text-[13px] leading-relaxed text-soft">
                            {paymentMethod.desc}
                          </span>
                        </span>
                      </label>

                      {selected && paymentMethod.id === "upi" && (
                        <div className="mt-3 pl-7">
                          <input
                            className={inputCls}
                            value={upiId}
                            onChange={(event) => setUpiId(event.target.value)}
                            placeholder="yourname@okbank"
                            inputMode="email"
                            aria-label="UPI id"
                          />
                        </div>
                      )}

                      {selected && paymentMethod.id === "card" && (
                        <div className="mt-3 grid gap-3 pl-7 sm:grid-cols-[1fr_110px_90px]">
                          <input
                            className={inputCls}
                            value={cardNumber}
                            onChange={(event) => setCardNumber(event.target.value)}
                            placeholder="1234 5678 9012 3456"
                            inputMode="numeric"
                            aria-label="Card number"
                          />

                          <input
                            className={inputCls}
                            value={expiry}
                            onChange={(event) => setExpiry(event.target.value)}
                            placeholder="MM/YY"
                            aria-label="Card expiry"
                          />

                          <input
                            className={inputCls}
                            value={cvv}
                            onChange={(event) => setCvv(event.target.value)}
                            placeholder="CVV"
                            inputMode="numeric"
                            aria-label="Card CVV"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 flex items-start gap-2 text-xs font-semibold leading-relaxed text-soft">
                <IconShield
                  width={14}
                  height={14}
                  className="mt-0.5 shrink-0 text-accent"
                />
                Demo payment — do not enter real UPI or card details.
              </p>
            </div>
          )}

          {/* Items + coupon — visible to guests and customers. */}
          <section className="order-1 rounded-[20px] border border-ink/10 bg-card p-6 lg:col-start-2 lg:row-start-1">
            <h2 className="text-lg font-bold tracking-tight">
              Your items
            </h2>

            <ul className="mt-5 divide-y divide-ink/10">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 py-3.5"
                >
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg">
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      sizes="44px"
                      className="object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">
                      {item.name}
                    </p>

                    <p className="text-xs font-semibold text-soft">
                      {formatINR(item.price)} each
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQty(item.id, item.qty - 1)}
                      aria-label={`Decrease ${item.name}`}
                      className="grid h-7 w-7 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent hover:text-accent"
                    >
                      <IconMinus width={13} height={13} />
                    </button>

                    <span className="w-6 text-center text-sm font-bold tabular-nums">
                      {item.qty}
                    </span>

                    <button
                      type="button"
                      onClick={() => setQty(item.id, item.qty + 1)}
                      aria-label={`Increase ${item.name}`}
                      className="grid h-7 w-7 place-items-center rounded-full border border-ink/15 transition-colors hover:border-accent hover:text-accent"
                    >
                      <IconPlus width={13} height={13} />
                    </button>
                  </div>

                  <p className="w-16 shrink-0 text-right text-sm font-bold">
                    {formatINR(item.price * item.qty)}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-5">
              <CouponField
                coupons={availableCoupons}
                code={couponCode}
                onCodeChange={(value) => {
                  setCouponCode(value);
                  if (couponMsg && !coupon) setCouponMsg("");
                }}
                coupon={coupon}
                message={couponMsg}
                onApply={applyCoupon}
                onRemove={() => {
                  setCoupon(null);
                  setCouponCode("");
                  setCouponMsg("");
                }}
              />
            </div>
          </section>

          {/* Bill + order/login action. */}
          <section className="order-4 rounded-[20px] border border-ink/10 bg-card p-6 lg:col-start-2 lg:row-start-2 lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-lg font-bold tracking-tight">
              Bill details
            </h2>

            <dl className="mt-4 space-y-2 text-sm font-semibold text-soft">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd className="text-ink">{formatINR(subtotal)}</dd>
              </div>

              {coupon && (
                <div className="flex justify-between text-accent">
                  <dt>Coupon ({coupon.code})</dt>
                  <dd>−{formatINR(coupon.discount)}</dd>
                </div>
              )}

              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd className="text-ink">
                  {totals.delivery === 0
                    ? "Free"
                    : formatINR(totals.delivery)}
                </dd>
              </div>

              <div className="flex justify-between">
                <dt>GST (5%)</dt>
                <dd className="text-ink">{formatINR(totals.gst)}</dd>
              </div>

              {/* Optional refundable steel thali deposit. */}
              <div className="rounded-xl border border-ink/10 bg-surface/50 p-3">
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={includeDeposit}
                    onChange={(event) =>
                      setIncludeDeposit(event.target.checked)
                    }
                    className="mt-1 h-4 w-4 shrink-0 accent-amber-600"
                  />

                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                        <IconShield
                          width={14}
                          height={14}
                          className="text-accent"
                        />
                        Add steel thali deposit
                      </span>

                      <span className="font-bold text-ink">
                        {formatINR(THALI_DEPOSIT)}
                      </span>
                    </span>

                    <span className="mt-1 block text-xs font-medium leading-relaxed text-soft">
                      Optional deposit. This amount is Refundable.
                    </span>
                  </span>
                </label>
              </div>

              {totals.deposit > 0 && (
                <div className="flex justify-between">
                  <dt>Steel thali deposit (Refundable)</dt>
                  <dd className="text-ink">
                    {formatINR(totals.deposit)}
                  </dd>
                </div>
              )}

              <div className="flex justify-between border-t border-dashed border-ink/15 pt-3 text-base font-extrabold text-ink">
                <dt>To pay</dt>
                <dd>{formatINR(totals.total)}</dd>
              </div>
            </dl>

            {/* Free delivery reward information. */}
            {user && (
              <div className="mt-4 rounded-xl border border-accent/25 bg-accent/5 p-3">
                {rewardLoading ? (
                  <p className="text-xs font-semibold text-soft">
                    Checking your delivery reward…
                  </p>
                ) : freeDeliveryAvailable ? (
                  <>
                    <p className="text-sm font-extrabold text-ink">
                      <IconCheck
                        width={15}
                        height={15}
                        className="mr-1 inline text-accent"
                      />
                      Free delivery unlocked!
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-soft">
                      Your next eligible checkout earns free delivery.
                      The reward is applied to all restaurant orders in
                      this checkout.
                    </p>
                  </>
                ) : (
                  <p className="text-xs font-semibold leading-relaxed text-soft">
                    {completedCheckouts > 0
                      ? `${completedCheckouts} completed checkout${completedCheckouts === 1 ? "" : "s"} counted. Complete ${
                          5 - (completedCheckouts % 5)
                        } more to reach your next free-delivery reward.`
                      : "Complete 5 successful checkouts to unlock free delivery on your 5th checkout."}
                  </p>
                )}
              </div>
            )}

            {!user && (
              <p className="mt-4 text-xs font-medium leading-relaxed text-soft">
                Log in to check your free-delivery reward eligibility.
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400"
              >
                {error}
              </p>
            )}

            {user && (
              <>
                <button
                  type="button"
                  onClick={placeOrder}
                  disabled={previewMode || processing || !selectedAddress}
                  className="mt-5 w-full rounded-full bg-ink py-3 text-sm font-bold text-canvas transition hover:bg-accent hover:text-onaccent active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {previewMode
                    ? "Preview only — ordering disabled"
                    : method === "cod"
                      ? "Place order"
                      : `Pay ${formatINR(totals.total)} (demo)`}
                </button>

                {!selectedAddress && (
                  <p className="mt-3 text-center text-[11px] font-bold text-accent">
                    Choose or add a delivery address to place your order.
                  </p>
                )}
              </>
) }

            <p className="mt-3 text-center text-[11px] font-semibold text-soft">
              Demo payment — no amount is charged.
            </p>
          </section>
        </div>
      </div>

      {processing && (
        <div
          className="anim-fade fixed inset-0 z-[110] grid place-items-center bg-canvas/60"
          role="status"
          aria-label="Processing payment"
        >
          <div className="flex flex-col items-center px-6 text-center">
            <PlateLoader className="h-32 w-32" />

            <p className="mt-7 text-lg font-bold tracking-tight">
              Processing {METHOD_LABEL[method]} payment…
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
