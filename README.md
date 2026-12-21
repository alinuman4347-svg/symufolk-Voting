# Symufolk · Employee of the Year 2026

A secure voting platform for Symufolk's Employee of the Year award.
Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Framer Motion · Supabase (Auth + Postgres + Storage).

## Quick start (demo mode, no setup)

```bash
npm install
npm run dev
```

Without Supabase variables the app runs a **demo backend** (`.data/demo-db.json`). It applies the same rules as the database,
but shows one-time codes on screen instead of emailing them.

- Voter: any roster email, e.g. `numan.ali@symufolk.com`
- Admin: `numan.ali@symufolk.com` at `/admin/login`
- Reset demo data: `npm run demo:reset`

## Production setup (Supabase)

1. Create a Supabase project. In **SQL Editor**, run `supabase/migrations/0001_init.sql`.
2. **Auth → Providers → Email**: enable Email and turn **off** "Allow new users to sign up" (no public registration).
3. **Auth → Email Templates → Magic Link**: include the code, e.g. `Your Symufolk voting code is {{ .Token }}`.
   Configure custom SMTP for reliable delivery.
4. Copy `.env.example` to `.env.local` and fill in the URL, anon key, service-role key and `SEED_SUPER_ADMIN_EMAIL`.
5. `npm run seed` loads the roster and photos and creates the first super admin.
6. Deploy (e.g. Vercel) with the same environment variables.

## Security model

| Rule | Where it is enforced |
| --- | --- |
| Only registered employees can sign in | Server checks the `employees` roster before sending a code; `shouldCreateUser: false` |
| One vote per employee | `vote_receipts.employee_id` PRIMARY KEY, written in the same transaction as the ballot (`cast_vote`) |
| No self votes, only eligible nominees, only while open | `cast_vote()` in Postgres, also checked in the server action |
| Ballot secrecy | `ballots` stores only `nominee_id`: no voter, no timestamp. Receipts and ballots are separate tables with no link |
| No direct table access | RLS on every table; receipts and ballots have no policies. Admins see aggregates only via `SECURITY DEFINER` functions |
| Sealed results | Ordinary admins see results only after voting closes. Super admins can view live tallies |
| Roster lock | Trigger blocks employee changes once voting leaves draft |
| Audit trail | Triggers and functions write to `audit_log`. Receipts, ballots and audit rows are append-only |
| Winner reveal | `get_published_winner()` returns data only when status is `closed` **and** an admin has published |

Admin roles live in `admin_users` (`admin` / `super_admin`). Add more with
`insert into admin_users (user_id, email, role) select id, email, 'admin' from auth.users where email = '…';`
(create the auth user first under Auth → Users).

## CSV import

Headers (flexible): `full_name, email, designation, department, joining_date (YYYY-MM-DD), is_nominee (true/false), photo_url`.
Rows are matched by email: existing employees are updated and new ones added. The admin Employees page has a template.

## Data notes

Nominee names, designations, departments and photos come from the Symufolk orientation site. **Placeholders**:
all emails (`firstname.lastname@symufolk.com`), all joining dates, Usman Asif's role and photo, and 11 extra team members
that bring the roster to 45. Replace them through the admin dashboard or a CSV import before opening voting.
