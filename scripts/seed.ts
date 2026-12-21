/**
 * Seeds Supabase with the initial roster, uploads photos and creates the first super admin.
 * Usage:  npm run seed      (reads .env.local)
 */
import { createClient } from "@supabase/supabase-js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ROSTER } from "../src/lib/seed-data.ts";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = (process.env.SEED_SUPER_ADMIN_EMAIL ?? "").trim().toLowerCase();
if (!url || !key) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");

const sb = createClient(url, key, { auth: { persistSession: false } });

async function uploadPhoto(publicPath: string | null, slug: string) {
  if (!publicPath) return null;
  const file = await readFile(path.join(process.cwd(), "public", publicPath));
  const objectPath = `seed/${slug}.webp`;
  const { error } = await sb.storage.from("employee-photos").upload(objectPath, file, { contentType: "image/webp", upsert: true });
  if (error) throw error;
  return sb.storage.from("employee-photos").getPublicUrl(objectPath).data.publicUrl;
}

const { data: settings } = await sb.from("election_settings").select("status").eq("id", 1).single();
if (settings?.status !== "draft") throw new Error("Election is not in draft; refusing to modify the roster.");

for (const e of ROSTER) {
  const slug = e.full_name.toLowerCase().replace(/[^a-z]+/g, "-");
  const photo_url = await uploadPhoto(e.photo, slug);
  const { error } = await sb.from("employees").upsert(
    { full_name: e.full_name, email: e.email, designation: e.designation, department: e.department, joining_date: e.joining_date, is_nominee: e.is_nominee, photo_url },
    { onConflict: "email" },
  );
  if (error) throw error;
  console.log(`✓ ${e.full_name}`);
}

// Placeholder window: opens tomorrow 09:00 PKT, closes in three weeks.
const start = new Date();
start.setUTCDate(start.getUTCDate() + 1);
start.setUTCHours(4, 0, 0, 0);
const end = new Date(start.getTime() + 21 * 86_400_000 + 9 * 3_600_000);
await sb.from("election_settings").update({ voting_starts_at: start.toISOString(), voting_ends_at: end.toISOString() }).eq("id", 1);

if (adminEmail) {
  let userId: string | undefined;
  const created = await sb.auth.admin.createUser({ email: adminEmail, email_confirm: true });
  userId = created.data.user?.id;
  if (!userId) {
    const { data } = await sb.auth.admin.listUsers({ perPage: 1000 });
    userId = data.users.find((u) => u.email?.toLowerCase() === adminEmail)?.id;
  }
  if (!userId) throw new Error(`Could not create admin ${adminEmail}`);
  const { error } = await sb.from("admin_users").upsert({ user_id: userId, email: adminEmail, role: "super_admin" });
  if (error) throw error;
  console.log(`✓ super admin ${adminEmail}`);
}
console.log(`Done: ${ROSTER.length} employees.`);
