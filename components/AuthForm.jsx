"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { useAuth } from "./AuthProvider";
import { IconShield, LogoMark } from "./icons";

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-sm font-medium outline-none transition-colors placeholder:font-normal placeholder:text-soft/60 focus:border-accent";
const labelCls = "mb-1.5 block text-[10px] font-bold uppercase tracking-[0.18em] text-soft";

function prettyNameFromEmail(email) {
  const base = email.split("@")[0].replace(/[._-]+/g, " ").trim();
  return base ? base.replace(/\b\w/g, (c) => c.toUpperCase()) : "Demo Customer";
}

/**
 * Dummy login/register form. Any details work — the session is stored
 * locally only. `mode` is "login" or "register".
 */
export default function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const router = useRouter();
  const { login } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [next, setNext] = useState("/account");

  useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("next");
    if (target && target.startsWith("/")) setNext(target);
  }, []);

  const finish = (details) => {
    login(details);
    router.push(next);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (isRegister && name.trim().length < 2) return setError("Please enter your name (demo — anything works).");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError("Please enter a valid email address (demo — anything works).");
    if (password.length < 4) return setError("Password needs at least 4 characters (demo — anything works).");
    setError("");
    finish({
      name: name.trim() || prettyNameFromEmail(email),
      email,
      phone: isRegister ? phone : phone,
    });
  };

  const demoLogin = () => {
    finish({ name: "Demo Customer", email: "customer@homemandi.demo", phone: "9876543210" });
  };

  const otherHref = isRegister
    ? `/login?next=${encodeURIComponent(next)}`
    : `/register?next=${encodeURIComponent(next)}`;

  return (
    <section className="shell pb-20 pt-28 sm:pt-32">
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
              ? "One step to your steel thali. Demo only — no verification, no emails."
              : "Log in to check out faster and track your demo orders."}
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
            <input id="hm-password" type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Anything with 4+ characters" autoComplete={isRegister ? "new-password" : "current-password"} />
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            className="w-full rounded-full bg-ink py-3.5 text-sm font-bold text-canvas transition-colors hover:bg-accent hover:text-onaccent"
          >
            {isRegister ? "Create account" : "Log in"}
          </motion.button>
        </form>

        <div className="my-5 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.2em] text-soft">
          <span className="h-px flex-1 bg-ink/10" /> or <span className="h-px flex-1 bg-ink/10" />
        </div>

        <button
          type="button"
          onClick={demoLogin}
          className="w-full rounded-full border border-ink/20 py-3.5 text-sm font-bold transition-colors hover:border-accent hover:text-accent"
        >
          One-click demo login
        </button>

        <p className="mt-6 text-center text-sm font-medium text-soft">
          {isRegister ? "Already have an account? " : "New to Home Mandi? "}
          <Link href={otherHref} className="font-bold text-accent hover:underline">
            {isRegister ? "Log in" : "Create an account"}
          </Link>
        </p>

        <p className="mt-6 flex items-center justify-center gap-1.5 border-t border-ink/10 pt-5 text-[11px] font-semibold text-soft">
          <IconShield width={13} height={13} className="text-accent" />
          Demo session — stored only in your browser, nothing is sent anywhere.
        </p>
      </motion.div>
    </section>
  );
}
