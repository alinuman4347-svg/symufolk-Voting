"use server";

import { redirect } from "next/navigation";
import { backend } from "@/lib/backend";
import type { Audience } from "@/lib/backend/types";
import { run } from "@/lib/action";
import { AppError } from "@/lib/types";
import { codeSchema } from "@/lib/validation";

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

export async function signOutAction(to: string = "/") {
  await backend.signOut();
  redirect(to === "/admin/login" ? "/admin/login" : "/");
}
