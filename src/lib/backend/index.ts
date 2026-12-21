import "server-only";
import { supabaseConfigured } from "@/lib/supabase/server";
import { demoBackend } from "./demo";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

if (!supabaseConfigured && process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_IN_PRODUCTION !== "true") {
  console.warn("[eoty] Supabase is not configured: running the DEMO backend. Set the Supabase env vars for production.");
}

export const backend: Backend = supabaseConfigured ? supabaseBackend : demoBackend;
export type { Backend } from "./types";
