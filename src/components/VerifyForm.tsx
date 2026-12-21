"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { requestCodeAction, verifyCodeAction } from "@/app/actions/auth";

type Props = { audience: "voter" | "admin"; next: string; tone?: "dark" | "light" };

export function VerifyForm({ audience, next, tone = "dark" }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState<string | null>(null);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, start] = useTransition();
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const dark = tone === "dark";

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = () =>
    start(async () => {
      setError(null);
      const res = await requestCodeAction(email, audience);
      if (!res.ok) return setError(res.error);
      setDemoCode(res.data?.demoCode ?? null);
      setDigits(Array(6).fill(""));
      setStep("code");
      setCooldown(30);
      setTimeout(() => inputs.current[0]?.focus(), 250);
    });

  const verify = (code: string) =>
    start(async () => {
      setError(null);
      const res = await verifyCodeAction(email, code, audience);
      if (!res.ok) {
        setError(res.error);
        setDigits(Array(6).fill(""));
        inputs.current[0]?.focus();
        return;
      }
      router.replace(next);
      router.refresh();
    });

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) {
      const all = clean.slice(0, 6).split("");
      const nextDigits = Array(6).fill("").map((_, k) => all[k] ?? "");
      setDigits(nextDigits);
      inputs.current[Math.min(all.length, 5)]?.focus();
      if (all.length === 6) verify(all.join(""));
      return;
    }
    const nextDigits = [...digits];
    nextDigits[i] = clean;
    setDigits(nextDigits);
    if (clean && i < 5) inputs.current[i + 1]?.focus();
    if (nextDigits.every((d) => d) && nextDigits.join("").length === 6) verify(nextDigits.join(""));
  };

  const label = dark ? "text-white/70" : "text-slate-600";
  const field = dark ? "field" : "field-light !py-3 !text-[15px]";

  return (
    <div>
      <AnimatePresence mode="wait">
        {step === "email" ? (
          <motion.form
            key="email"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.25 }}
            onSubmit={(e) => {
              e.preventDefault();
              sendCode();
            }}
            className="space-y-5"
            noValidate
          >
            <div>
              <label htmlFor="email" className={`mb-2 block text-sm font-medium ${label}`}>
                {audience === "admin" ? "Admin email" : "Company email"}
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                autoFocus
                placeholder="firstname.lastname@symufolk.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={field}
                aria-invalid={!!error}
                aria-describedby={error ? "verify-error" : undefined}
              />
            </div>
            <button type="submit" disabled={pending || !email} className={`${dark ? "btn-primary" : "btn-navy"} w-full py-3.5`}>
              {pending ? <Spinner /> : null}
              {pending ? "Checking…" : "Send verification code"}
            </button>
          </motion.form>
        ) : (
          <motion.form
            key="code"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.25 }}
            onSubmit={(e) => {
              e.preventDefault();
              verify(digits.join(""));
            }}
            className="space-y-5"
          >
            <div>
              <p className={`text-sm ${label}`}>
                We sent a 6-digit code to <span className={dark ? "font-medium text-white" : "font-medium text-slate-900"}>{email}</span>
              </p>
              <fieldset className="mt-4">
                <legend className="sr-only">6-digit verification code</legend>
                <div className="flex justify-between gap-2">
                  {digits.map((d, i) => (
                    <input
                      key={i}
                      ref={(el) => {
                        inputs.current[i] = el;
                      }}
                      value={d}
                      onChange={(e) => setDigit(i, e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Backspace" && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
                      }}
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      aria-label={`Digit ${i + 1}`}
                      disabled={pending}
                      className={`h-14 w-full min-w-0 rounded-2xl text-center text-2xl font-semibold tabular-nums transition outline-none sm:h-16 ${
                        dark
                          ? "border border-white/12 bg-white/[0.06] text-white focus:border-brand focus:ring-4 focus:ring-brand/20"
                          : "border border-slate-200 bg-white text-slate-900 focus:border-navy focus:ring-4 focus:ring-navy/10"
                      }`}
                    />
                  ))}
                </div>
              </fieldset>
            </div>
            {demoCode && (
              <p className="rounded-xl border border-gold/30 bg-gold/10 px-3 py-2 text-center text-sm text-gold-2">
                Demo mode code: <span className="font-semibold tracking-[0.3em] text-white">{demoCode}</span>
              </p>
            )}
            <button type="submit" disabled={pending || digits.join("").length !== 6} className={`${dark ? "btn-primary" : "btn-navy"} w-full py-3.5`}>
              {pending ? <Spinner /> : null}
              {pending ? "Verifying…" : "Verify & continue"}
            </button>
            <div className={`flex items-center justify-between text-sm ${dark ? "text-white/55" : "text-slate-500"}`}>
              <button type="button" className="underline-offset-4 hover:underline" onClick={() => setStep("email")}>
                Use a different email
              </button>
              <button type="button" disabled={cooldown > 0 || pending} onClick={sendCode} className="underline-offset-4 hover:underline disabled:opacity-50 disabled:no-underline">
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {error && (
          <motion.p
            id="verify-error"
            role="alert"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`mt-4 rounded-xl px-3.5 py-2.5 text-sm ${dark ? "border border-rose-400/30 bg-rose-500/10 text-rose-200" : "border border-rose-200 bg-rose-50 text-rose-700"}`}
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
