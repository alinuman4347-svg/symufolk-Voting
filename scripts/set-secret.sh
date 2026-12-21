#!/bin/zsh
# Writes the Supabase secret key (and optionally the admin email) into .env.local
# without echoing it to the screen.
set -e
cd "$(dirname "$0")/.."
printf "Paste the Supabase secret/service_role key (input hidden), then Enter: "
read -rs KEY; echo
KEY="${KEY//[[:space:]]/}"
if [[ -z "$KEY" ]]; then echo "No key entered. Nothing changed."; exit 1; fi
CURRENT_ADMIN="$(grep -E '^SEED_SUPER_ADMIN_EMAIL=' .env.local | cut -d= -f2-)"
printf "Admin email for the first super admin [%s]: " "$CURRENT_ADMIN"
read -r ADMIN
ADMIN="${ADMIN:-$CURRENT_ADMIN}"
KEY="$KEY" ADMIN="$ADMIN" python3 - <<'PY'
import os, re
p = ".env.local"
s = open(p).read()
s = re.sub(r"^SUPABASE_SERVICE_ROLE_KEY=.*$", lambda m: "SUPABASE_SERVICE_ROLE_KEY=" + os.environ["KEY"], s, flags=re.M)
s = re.sub(r"^SEED_SUPER_ADMIN_EMAIL=.*$", lambda m: "SEED_SUPER_ADMIN_EMAIL=" + os.environ["ADMIN"].strip().lower(), s, flags=re.M)
open(p, "w").write(s)
PY
chmod 600 .env.local
echo "Saved to .env.local (key length ${#KEY}). Tell Claude: done."
