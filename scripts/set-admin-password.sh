#!/usr/bin/env bash
# Sets the password for an admin account. The password is read hidden and never printed or saved to disk.
set -euo pipefail
cd "$(dirname "$0")/.."
default=$(grep -E '^SEED_SUPER_ADMIN_EMAIL=' .env.local | cut -d= -f2-)
read -r -p "Admin email [${default}]: " email
email=${email:-$default}
read -r -s -p "New password (min 10 characters, hidden): " pw1; echo
read -r -s -p "Type it again: " pw2; echo
[ "$pw1" = "$pw2" ] || { echo "Passwords don't match."; exit 1; }
[ ${#pw1} -ge 10 ] || { echo "Use at least 10 characters."; exit 1; }
ADMIN_EMAIL="$email" ADMIN_PW="$pw1" node --env-file=.env.local --input-type=module -e '
import { createClient } from "@supabase/supabase-js";
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
const { data: adm } = await sb.from("admin_users").select("user_id").eq("email", email).maybeSingle();
if (!adm) { console.error("Not an admin: " + email); process.exit(1); }
const { error } = await sb.auth.admin.updateUserById(adm.user_id, { password: process.env.ADMIN_PW, email_confirm: true });
if (error) { console.error("Failed: " + error.message); process.exit(1); }
console.log("✓ Password set for " + email + ". Sign in at /admin/login.");
'
