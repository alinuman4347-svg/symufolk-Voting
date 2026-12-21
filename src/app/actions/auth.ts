"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { backend } from "@/lib/backend";
import type { Audience } from "@/lib/backend/types";
import { run } from "@/lib/action";
import { AppError } from "@/lib/types";
import { codeSchema } from "@/lib/validation";
import { createUserClient, supabaseConfigured } from "@/lib/supabase/server";

const aud = (a: string): Audience => (a === "admin" ? "admin" : "voter");

export async function requestCodeAction(email: string, audience: string) {
  return run(async () => {
    if (typeof email !== "string" || email.length > 200) throw new AppError("INVALID_DOMAIN");
    return backend.requestCode(email, aud(audience));
  });
}

export async function verifyCodeAction(email: string, code: string, audience: string) {
  return run(async () => {
    if (!codeSchema.safeParse(code).success) throw new AppError("INVALID_CODE");
    await backend.verifyCode(email, code, aud(audience));
  });
}

export async function signInByNameAction(employeeId: string, pin: string) {
  return run(async () => {
    if (typeof employeeId !== "string" || employeeId.length > 64) throw new AppError("NOT_REGISTERED");
    if (typeof pin !== "string" || !/^\d{6}$/.test(pin)) throw new AppError("BAD_PIN");
    await backend.signInByName(employeeId, pin);
  });
}

export async function signInByEmailAction(email: string) {
  return run(async () => {
    if (typeof email !== "string" || email.length > 200) throw new AppError("INVALID_DOMAIN");
    await backend.signInByEmail(email);
  });
}

export async function adminPasswordAction(email: string, password: string) {
  return run(async () => {
    if (typeof email !== "string" || typeof password !== "string" || email.length > 200 || password.length > 200) {
      throw new AppError("BAD_LOGIN");
    }
    await backend.signInAdmin(email, password);
  });
}

export async function signOutAction(to: string = "/") {
  await backend.signOut();
  redirect(to === "/admin/login" ? "/admin/login" : "/");
}

/** Starts Microsoft (Azure AD) sign-in. The callback checks the roster before admitting anyone. */
export async function microsoftSignInAction(audience: string) {
  const a = aud(audience);
  const back = a === "admin" ? "/admin/login" : "/verify";
  if (!supabaseConfigured) redirect(`${back}?error=MICROSOFT_FAILED`);
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const sb = await createUserClient();
  const { data, error } = await sb.auth.signInWithOAuth({
    provider: "azure",
    options: { scopes: "openid email profile", redirectTo: `${proto}://${host}/auth/callback?aud=${a}` },
  });
  if (error || !data.url) redirect(`${back}?error=MICROSOFT_FAILED`);
  redirect(data.url);
}
