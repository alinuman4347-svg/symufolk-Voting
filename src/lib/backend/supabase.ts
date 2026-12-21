import "server-only";
import { cookies } from "next/headers";
import type { PostgrestError } from "@supabase/supabase-js";
import { createServiceClient, createUserClient } from "@/lib/supabase/server";
import { AppError, ERROR_MESSAGES, type Employee, type EmployeeInput } from "@/lib/types";
import { assertCompanyEmail, normaliseEmail } from "@/lib/validation";
import type { Backend } from "./types";

type Row = Record<string, unknown>;

function fail(error: PostgrestError | { message: string; code?: string; status?: number } | null): never {
  const msg = error?.message ?? "";
  const code = Object.keys(ERROR_MESSAGES).find((k) => msg.includes(k));
  if (code) throw new AppError(code);
  if ((error as PostgrestError)?.code === "23505") throw new AppError("DUPLICATE_EMAIL");
  if ((error as PostgrestError)?.code === "42501") throw new AppError("FORBIDDEN");
  console.error("[supabase]", error);
  throw new AppError("UNKNOWN");
}

const toEmployee = (r: Row): Employee => ({
  id: r.id as string,
  fullName: r.full_name as string,
  email: r.email as string,
  designation: r.designation as string,
  department: r.department as string,
  joiningDate: r.joining_date as string,
  photoUrl: (r.photo_url as string) ?? null,
  isNominee: r.is_nominee as boolean,
  isActive: r.is_active as boolean,
});

const fromInput = (i: EmployeeInput) => ({
  full_name: i.fullName,
  email: normaliseEmail(i.email),
  designation: i.designation,
  department: i.department,
  joining_date: i.joiningDate,
  is_nominee: i.isNominee,
  is_active: i.isActive,
  ...(i.photoUrl !== undefined ? { photo_url: i.photoUrl } : {}),
});

async function ensureAuthUser(email: string): Promise<string> {
  const svc = createServiceClient();
  const created = await svc.auth.admin.createUser({ email, email_confirm: true });
  if (created.data.user) return created.data.user.id;
  // Already exists: find it.
  for (let page = 1; page < 50; page++) {
    const { data, error } = await svc.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(error);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email);
    if (hit) return hit.id;
    if (data.users.length < 200) break;
  }
  fail(created.error);
}

/** Signs the browser in as one roster employee. No email is sent: the token is minted and redeemed server-side. */
async function startVoterSession(by: "id" | "email", value: string) {
  const svc = createServiceClient();
  const { data: emp, error } = await svc.from("employees").select("id, email, auth_user_id, is_active").eq(by, value).maybeSingle();
  if (error) fail(error);
  if (!emp || !emp.is_active) throw new AppError("NOT_REGISTERED");
  if (!emp.auth_user_id) {
    const userId = await ensureAuthUser(emp.email);
    const { error: linkErr } = await svc.from("employees").update({ auth_user_id: userId }).eq("id", emp.id);
    if (linkErr) fail(linkErr);
  }
  const { data: link, error: linkErr } = await svc.auth.admin.generateLink({ type: "magiclink", email: emp.email });
  if (linkErr || !link.properties?.hashed_token) fail(linkErr);
  const sb = await createUserClient();
  const { error: otpErr } = await sb.auth.verifyOtp({ token_hash: link.properties.hashed_token, type: "magiclink" });
  if (otpErr) fail(otpErr);
}

async function rpc<T = Row[]>(fn: string, args?: Row): Promise<T> {
  const sb = await createUserClient();
  const { data, error } = await sb.rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

export const supabaseBackend: Backend = {
  mode: "supabase",

  async getPublicSummary() {
    const [r] = await rpc<Row[]>("get_public_summary");
    return {
      totalEmployees: r.total_employees as number,
      totalNominees: r.total_nominees as number,
      status: r.status as "draft",
      votingStartsAt: (r.voting_starts_at as string) ?? null,
      votingEndsAt: (r.voting_ends_at as string) ?? null,
      votingOpen: r.voting_open as boolean,
      winnerPublished: r.winner_published as boolean,
    };
  },

  async getPublishedWinner() {
    const rows = await rpc<Row[]>("get_published_winner");
    const r = rows?.[0];
    if (!r) return null;
    return {
      id: r.id as string,
      fullName: r.full_name as string,
      designation: r.designation as string,
      department: r.department as string,
      photoUrl: (r.photo_url as string) ?? null,
      publishedAt: r.published_at as string,
    };
  },

  async requestCode(rawEmail, audience) {
    const email = normaliseEmail(rawEmail);
    const svc = createServiceClient();
    if (audience === "voter") {
      assertCompanyEmail(email);
      const { data: emp, error } = await svc
        .from("employees")
        .select("id, auth_user_id, is_active")
        .eq("email", email)
        .maybeSingle();
      if (error) fail(error);
      if (!emp || !emp.is_active) throw new AppError("NOT_REGISTERED");
      if (!emp.auth_user_id) {
        const userId = await ensureAuthUser(email);
        const { error: linkErr } = await svc.from("employees").update({ auth_user_id: userId }).eq("id", emp.id);
        if (linkErr) fail(linkErr);
      }
    } else {
      const { data: adm, error } = await svc.from("admin_users").select("user_id").eq("email", email).maybeSingle();
      if (error) fail(error);
      if (!adm) throw new AppError("NOT_ADMIN");
    }
    const sb = await createUserClient();
    // shouldCreateUser:false → no public sign-up is possible through this endpoint.
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (error) {
      if (error.code === "over_email_send_rate_limit") throw new AppError("EMAIL_LIMIT");
      if (error.status === 429) throw new AppError("RATE_LIMITED");
      fail(error);
    }
    return {};
  },

  async listVoterNames() {
    const { data, error } = await createServiceClient()
      .from("employees")
      .select("id, full_name, department")
      .eq("is_active", true)
      .order("full_name");
    if (error) fail(error);
    return (data ?? []).map((r) => ({ id: r.id as string, fullName: r.full_name as string, department: r.department as string }));
  },

  async signInByName(employeeId, pin) {
    const svc = createServiceClient();
    const { data: check, error: pinErr } = await svc.rpc("verify_employee_pin", { p_employee_id: employeeId, p_pin: pin });
    if (pinErr) fail(pinErr);
    if (check === "locked") throw new AppError("PIN_LOCKED");
    if (check === "no_pin") throw new AppError("PIN_MISSING");
    if (check !== "ok") throw new AppError("BAD_PIN");
    await startVoterSession("id", employeeId);
  },

  async signInByEmail(rawEmail) {
    const email = normaliseEmail(rawEmail);
    assertCompanyEmail(email);
    await startVoterSession("email", email);
  },

  async signInAdmin(rawEmail, password) {
    const email = normaliseEmail(rawEmail);
    const sb = await createUserClient();
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) throw new AppError(error.status === 429 ? "RATE_LIMITED" : "BAD_LOGIN");
    const { data: isAdmin } = await sb.rpc("is_admin");
    if (!isAdmin) {
      await sb.auth.signOut();
      throw new AppError("BAD_LOGIN");
    }
  },

  async verifyCode(rawEmail, code, audience) {
    const email = normaliseEmail(rawEmail);
    const sb = await createUserClient();
    const { error } = await sb.auth.verifyOtp({ email, token: code, type: "email" });
    if (error) throw new AppError(error.status === 429 ? "RATE_LIMITED" : "INVALID_CODE");
    let ok = false;
    if (audience === "voter") {
      const { data } = await sb.rpc("get_voter_status");
      ok = Boolean(data?.[0]);
    } else {
      const { data } = await sb.rpc("is_admin");
      ok = data === true;
    }
    if (!ok) {
      await sb.auth.signOut();
      throw new AppError(audience === "voter" ? "NOT_REGISTERED" : "NOT_ADMIN");
    }
  },

  async signOut() {
    // "local" clears this browser's session without depending on a network call;
    // then remove any Supabase auth cookies left behind so sign-out always works.
    const sb = await createUserClient();
    try {
      await sb.auth.signOut({ scope: "local" });
    } catch {
      // ignore: cookies are removed below either way
    }
    const store = await cookies();
    for (const c of store.getAll()) if (c.name.startsWith("sb-")) store.delete(c.name);
  },

  async getVoter() {
    const sb = await createUserClient();
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) return null;
    const { data, error } = await sb.rpc("get_voter_status");
    if (error || !data?.[0]) return null;
    return { employeeId: data[0].employee_id, fullName: data[0].full_name, hasVoted: data[0].has_voted };
  },

  async getAdmin() {
    const sb = await createUserClient();
    const { data: auth } = await sb.auth.getUser();
    if (!auth.user) return null;
    // Admin rights only for password sessions; a name sign-in never counts (enforced in SQL too).
    const { data: isAdmin } = await sb.rpc("is_admin");
    if (!isAdmin) return null;
    const { data } = await sb.from("admin_users").select("user_id, email, role").eq("user_id", auth.user.id).maybeSingle();
    return data ? { userId: data.user_id, email: data.email, role: data.role } : null;
  },

  async getBallotNominees() {
    const rows = await rpc<Row[]>("get_ballot_nominees");
    return rows.map((r) => ({
      id: r.id as string,
      fullName: r.full_name as string,
      designation: r.designation as string,
      department: r.department as string,
      joiningDate: r.joining_date as string,
      photoUrl: (r.photo_url as string) ?? null,
    }));
  },

  async castVote(nomineeId) {
    await rpc("cast_vote", { p_nominee_id: nomineeId });
  },

  admin: {
    async overview() {
      const [r] = await rpc<Row[]>("get_admin_overview");
      return {
        totalEmployees: r.total_employees as number,
        totalNominees: r.total_nominees as number,
        totalVotes: r.total_votes as number,
        status: r.status as "draft",
        votingStartsAt: (r.voting_starts_at as string) ?? null,
        votingEndsAt: (r.voting_ends_at as string) ?? null,
        votingOpen: r.voting_open as boolean,
        winnerEmployeeId: (r.winner_employee_id as string) ?? null,
        winnerPublishedAt: (r.winner_published_at as string) ?? null,
        resultsVisible: r.results_visible as boolean,
      };
    },

    async results() {
      const rows = await rpc<Row[]>("get_results");
      return rows.map((r) => ({
        nomineeId: r.nominee_id as string,
        fullName: r.full_name as string,
        designation: r.designation as string,
        department: r.department as string,
        photoUrl: (r.photo_url as string) ?? null,
        votes: r.votes as number,
      }));
    },

    async participation() {
      const rows = await rpc<Row[]>("get_participation");
      return {
        byDay: rows
          .filter((r) => r.kind === "day")
          .map((r) => ({ day: r.bucket as string, voted: r.voted as number }))
          .sort((a, b) => a.day.localeCompare(b.day)),
        byDepartment: rows
          .filter((r) => r.kind === "department")
          .map((r) => ({ department: r.bucket as string, voted: r.voted as number, total: r.total as number }))
          .sort((a, b) => b.total - a.total),
      };
    },

    async listEmployees() {
      const sb = await createUserClient();
      const { data, error } = await sb.from("employees").select("*").order("full_name");
      if (error) fail(error);
      return (data ?? []).map(toEmployee);
    },

    async createEmployee(input) {
      const sb = await createUserClient();
      const { data, error } = await sb.from("employees").insert(fromInput(input)).select("*").single();
      if (error) fail(error);
      return toEmployee(data);
    },

    async updateEmployee(id, input) {
      const sb = await createUserClient();
      const { error, count } = await sb.from("employees").update(fromInput(input), { count: "exact" }).eq("id", id);
      if (error) fail(error);
      if (!count) throw new AppError("FORBIDDEN");
    },

    async deleteEmployee(id) {
      const sb = await createUserClient();
      const { error, count } = await sb.from("employees").delete({ count: "exact" }).eq("id", id);
      if (error) fail(error);
      if (!count) throw new AppError("FORBIDDEN");
    },

    async uploadPhoto(id, file) {
      const sb = await createUserClient();
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${id}/${Date.now()}.${ext}`;
      const { error } = await sb.storage.from("employee-photos").upload(path, file, { contentType: file.type, upsert: false });
      if (error) fail(error);
      const url = sb.storage.from("employee-photos").getPublicUrl(path).data.publicUrl;
      const { error: upErr, count } = await sb.from("employees").update({ photo_url: url }, { count: "exact" }).eq("id", id);
      if (upErr) fail(upErr);
      if (!count) throw new AppError("FORBIDDEN");
      return url;
    },

    async importEmployees(rows) {
      const sb = await createUserClient();
      const { data: existing, error } = await sb.from("employees").select("email");
      if (error) fail(error);
      const known = new Set((existing ?? []).map((e) => e.email));
      const payload = rows.map((r) => fromInput({ ...r, photoUrl: r.photoUrl || undefined }));
      // Upsert rows with and without a photo separately so existing photos are never blanked.
      const withPhoto = payload.filter((p) => "photo_url" in p);
      const withoutPhoto = payload.filter((p) => !("photo_url" in p));
      for (const batch of [withPhoto, withoutPhoto]) {
        if (!batch.length) continue;
        const { error: upErr } = await sb.from("employees").upsert(batch, { onConflict: "email" });
        if (upErr) fail(upErr);
      }
      const created = payload.filter((p) => !known.has(p.email)).length;
      return { created, updated: payload.length - created };
    },

    async updateWindow(startsAt, endsAt) {
      await rpc("update_voting_window", { p_starts: startsAt, p_ends: endsAt });
    },

    async setStatus(status) {
      await rpc("set_election_status", { p_status: status });
    },

    async publishWinner(employeeId) {
      await rpc("publish_winner", { p_employee_id: employeeId });
    },

    async unpublishWinner() {
      await rpc("unpublish_winner");
    },

    async audit(limit = 200) {
      const sb = await createUserClient();
      const { data, error } = await sb
        .from("audit_log")
        .select("id, actor_email, action, details, created_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) fail(error);
      return (data ?? []).map((r) => ({
        id: String(r.id),
        actorEmail: r.actor_email,
        action: r.action,
        details: r.details ?? {},
        createdAt: r.created_at,
      }));
    },

    async log(action, details = {}) {
      await rpc("log_admin_action", { p_action: action, p_details: details });
    },
  },
};
