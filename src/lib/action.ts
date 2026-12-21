import "server-only";
import { AppError, ERROR_MESSAGES, type ActionResult } from "@/lib/types";

/** Wraps a server action so every failure becomes a typed, user-safe message. */
export async function run<T>(fn: () => Promise<T>, message?: string): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    return { ok: true, data, message };
  } catch (err) {
    // Let Next.js redirects / notFound propagate.
    if (err && typeof err === "object" && "digest" in err && String((err as { digest: unknown }).digest).startsWith("NEXT_")) throw err;
    if (err instanceof AppError) return { ok: false, code: String(err.code), error: err.message };
    console.error(err);
    return { ok: false, code: "UNKNOWN", error: ERROR_MESSAGES.UNKNOWN };
  }
}
