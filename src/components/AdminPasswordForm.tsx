"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { adminPasswordAction } from "@/app/actions/auth";
import { Spinner } from "@/components/VerifyForm";

export function AdminPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          setError(null);
          const res = await adminPasswordAction(email, password);
          if (!res.ok) return setError(res.error);
          router.replace("/admin");
          router.refresh();
        });
      }}
    >
      <div>
        <label htmlFor="admin-email" className="mb-2 block text-sm font-medium text-slate-600">Admin email</label>
        <input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="firstname.lastname@symufolk.com" className="field-light !py-3 !text-[15px]" />
      </div>
      <div>
        <label htmlFor="admin-password" className="mb-2 block text-sm font-medium text-slate-600">Password</label>
        <input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
          className="field-light !py-3 !text-[15px]" />
      </div>
      {error && <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
      <button type="submit" disabled={pending || !email || !password} className="btn-navy w-full py-3.5">
        {pending ? <Spinner /> : "Sign in"}
      </button>
    </form>
  );
}
