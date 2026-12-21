"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { signInByEmailAction } from "@/app/actions/auth";
import { Spinner } from "@/components/VerifyForm";

/** Voter sign-in with company email only. */
export function EmailLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const res = await signInByEmailAction(email);
          if (!res.ok) return setError(res.error);
          router.replace("/vote");
          router.refresh();
        });
      }}
    >
      <div>
        <label htmlFor="voter-email" className="mb-2 block text-sm font-medium text-white/70">Company email</label>
        <input
          id="voter-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          autoFocus
          placeholder="firstname.lastname@symufolk.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
        />
      </div>
      {error && (
        <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p>
      )}
      <button type="submit" disabled={pending || !email} className="btn-primary w-full py-3.5">
        {pending ? <Spinner /> : "Continue"}
      </button>
    </form>
  );
}
