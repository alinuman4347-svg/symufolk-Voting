// Generates personal 6-digit PINs and stores only their bcrypt hashes in Supabase.
// The plain PINs are written to roster/pins.csv (git-ignored) for HR to hand out.
//   npm run pins            → PINs only for people who don't have one yet
//   npm run pins -- --all   → new PINs for everyone (old ones stop working)
import { randomInt } from "node:crypto";
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
const all = process.argv.includes("--all");

const { data: people, error } = await sb.from("employees").select("id, full_name, email, department").eq("is_active", true).order("full_name");
if (error) throw error;
const { data: existing, error: e2 } = await sb.from("employee_pins").select("employee_id");
if (e2) throw e2;
const has = new Set((existing ?? []).map((r) => r.employee_id));
const targets = (people ?? []).filter((p) => all || !has.has(p.id));

const weak = new Set(["000000", "111111", "123456", "654321", "121212", "112233"]);
const rows: string[] = ["name,email,department,pin"];
for (const p of targets) {
  let pin: string;
  do pin = String(randomInt(0, 1_000_000)).padStart(6, "0"); while (weak.has(pin));
  const { error: setErr } = await sb.rpc("set_employee_pin", { p_employee_id: p.id, p_pin: pin });
  if (setErr) throw setErr;
  const q = (v: string) => `"${String(v).replace(/"/g, '""')}"`;
  rows.push([q(p.full_name), q(p.email), q(p.department), pin].join(","));
}

mkdirSync("roster", { recursive: true });
const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-");
const file = `roster/pins-${all ? "all" : "new"}-${stamp}.csv`;
writeFileSync(file, rows.join("\n") + "\n", { mode: 0o600 });
chmodSync(file, 0o600);
console.log(`PINs set for ${targets.length} of ${people?.length ?? 0} people → ${file}`);
