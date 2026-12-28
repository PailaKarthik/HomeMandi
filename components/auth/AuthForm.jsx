"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "@/providers/AuthProvider";
import { IconEye, IconEyeOff, IconShield, LogoMark } from "@/components/ui/icons";
import BackButton from "@/components/ui/BackButton";
import { roleHome } from "@/lib/domain/roles";

/**
 * Only internal paths are honored as post-login targets — external
 * (`//evil.com`), backslash, and login/register loops are rejected.
 */
function safeNextPath(target) {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.startsWith("/\\")) return null;
  if (target.startsWith("/login") || target.startsWith("/register")) return null;
  return target;
}

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const labelCls = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-soft";

/**
 * Login/register form against the real API (JWT session).
 * `mode` is "login" or "register". After success the user goes to the
 * validated `next` path, or to their role home when none was given.
 */
export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const { login, register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState(null);

  useEffect(() => {
    setNext(safeNextPath(new URLSearchParams(window.location.search).get("next")));
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (isRegister && name.trim().length < 2) return setError("Please enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError("Please enter a valid email address.");
    if (phone.trim() && phone.replace(/\D/g, "").length < 10)
      return setError("Phone number needs at least 10 digits.");
    if (password.length < 8) return setError("Password needs at least 8 characters.");
    if (!/[a-zA-Z]/.test(password) || !/\d/.test(password))
      return setError("Password needs at least one letter and one number.");
    if (isRegister && password !== confirmPassword)
      return setError("Passwords do not match. Please type the same password in both boxes.");
    setError("");
    setBusy(true);
    try {
      const signedInUser = isRegister
        ? await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim() })
        : await login({ email: email.trim(), password });
      // Staff always land on their own dashboard after login/relogin —
      // never on a customer page carried in `next`. A hard navigation is
      // used so the server layout re-renders with the staff cookie (no
      // offers strip/footer/customer chrome carried over from login).
      const isStaff = ["admin", "restaurant", "delivery"].includes(signedInUser.role);
      if (isStaff) window.location.replace(roleHome(signedInUser.role));
      else router.push(next ?? roleHome(signedInUser.role));
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const otherHref = isRegister
    ? `/login?next=${encodeURIComponent(next ?? "/account")}`
    : `/register?next=${encodeURIComponent(next ?? "/account")}`;

  return (
    <section className="shell pb-10 pt-[70px] sm:pt-[72px]">
      <div className="mx-auto mb-3 w-full max-w-md">
        <BackButton fallback="/" />
      </div>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto w-full max-w-md rounded-[24px] border border-ink/10 bg-card p-7 sm:p-9"
      >
        <div className="flex flex-col items-center text-center">
          <LogoMark size={52} />
          <h1 className="balance mt-5 text-3xl font-extrabold tracking-tight">
            {isRegister ? (
              <>Create your <em className="font-display font-medium italic text-accent">account</em></>
            ) : (
              <>Welcome <em className="font-display font-medium italic text-accent">back</em></>
            )}
          </h1>
          <p className="pretty mt-2.5 text-sm leading-relaxed text-soft">
            {isRegister
              ? "Create an account to order food and track your delivery. No email verification needed."
              : "Log in to order faster and track your orders."}
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
          {isRegister && (
            <div>
              <label htmlFor="hm-name" className={labelCls}>Full name</label>
              <input id="hm-name" className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Aarav Khan" autoComplete="name" />
            </div>
          )}
          <div>
            <label htmlFor="hm-email" className={labelCls}>Email</label>
            <input id="hm-email" type="email" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
          </div>
          {isRegister && (
            <div>
              <label htmlFor="hm-phone" className={labelCls}>Phone (optional)</label>
              <input id="hm-phone" type="tel" className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" autoComplete="tel" />
            </div>
          )}
          <div>
            <label htmlFor="hm-password" className={labelCls}>Password</label>
            <div className="relative">
              <input
                id="hm-password"
                type={showPassword ? "text" : "password"}
                className={`${inputCls} pr-12`}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters, with a number"
                autoComplete={isRegister ? "new-password" : "current-password"}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-soft transition-colors hover:bg-accent/10 hover:text-accent"
              >
                {showPassword ? <IconEyeOff width={18} height={18} /> : <IconEye width={18} height={18} />}
              </button>
            </div>
          </div>
          {isRegister && (
            <div>
              <label htmlFor="hm-confirm" className={labelCls}>Confirm password</label>
              <input id="hm-confirm" type={showPassword ? "text" : "password"} className={inputCls} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Type the same password again" autoComplete="new-password" />
            </div>
          )}

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            className="w-full rounded-full bg-ink py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
          >
            {busy ? "Please wait…" : isRegister ? "Create account" : "Log in"}
          </motion.button>
        </form>

        <p className="mt-6 text-center text-sm font-medium text-soft">
          {isRegister ? "Already have an account? " : "New to Home Mandi? "}
          <Link href={otherHref} className="font-bold text-accent hover:underline">
            {isRegister ? "Log in" : "Create an account"}
          </Link>
        </p>

        <p className="mt-6 flex items-center justify-center gap-1.5 border-t border-ink/10 pt-5 text-[11px] font-semibold text-soft">
          <IconShield width={13} height={13} className="text-accent" />
          Secured session — passwords are hashed and never stored in plain text.
        </p>
      </motion.div>
    </section>
  );
}
