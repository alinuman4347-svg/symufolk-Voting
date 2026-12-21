import "server-only";
/**
 * DEMO backend — used automatically when Supabase environment variables are absent.
 * Persists to .data/demo-db.json and mirrors the rules enforced by the SQL functions
 * (one vote per employee, no self votes, sealed results, roster lock, audit log,
 * receipts and ballots stored separately). One-time codes are shown on screen
 * instead of emailed. Not for production use.
 */
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import { ROSTER } from "@/lib/seed-data";
import {
  AppError, type AdminRole, type AuditEntry, type ElectionStatus, type Employee,
} from "@/lib/types";
import { assertCompanyEmail, normaliseEmail } from "@/lib/validation";
import type { Backend } from "./types";

type DB = {
  employees: Employee[];
  admins: { email: string; role: AdminRole }[];
  settings: {
    status: ElectionStatus;
    votingStartsAt: string | null;
    votingEndsAt: string | null;
    winnerEmployeeId: string | null;
    winnerPublishedAt: string | null;
  };
  receipts: { employeeId: string; votedAt: string }[]; // who voted
  ballots: { id: string; nomineeId: string }[]; // what was voted — no voter, no time
  codes: { email: string; hash: string; expires: number; attempts: number; sentAt: number }[];
  audit: AuditEntry[];
};

const FILE = path.join(process.cwd(), ".data", "demo-db.json");
const COOKIE = "eoty_demo_session";
const SECRET = process.env.DEMO_SESSION_SECRET || "symufolk-demo-only-secret";
let cache: DB | null = null;
let queue: Promise<unknown> = Promise.resolve();

function seed(): DB {
  const now = Date.now();
  const day = 86_400_000;
  return {
    employees: ROSTER.map((e) => ({
      id: randomUUID(),
      fullName: e.full_name,
      email: e.email,
      designation: e.designation,
      department: e.department,
      joiningDate: e.joining_date,
      photoUrl: e.photo,
      isNominee: e.is_nominee,
      isActive: true,
    })),
    admins: [{ email: "numan.ali@symufolk.com", role: "super_admin" }],
    settings: {
      status: "open",
      votingStartsAt: new Date(now - day).toISOString(),
      votingEndsAt: new Date(now + 14 * day).toISOString(),
      winnerEmployeeId: null,
      winnerPublishedAt: null,
    },
    receipts: [],
    ballots: [],
    codes: [],
    audit: [],
  };
}

async function load(): Promise<DB> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(FILE, "utf8")) as DB;
  } catch {
    cache = seed();
    await save(cache);
  }
  return cache;
}

async function save(db: DB) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2));
}

/** Serialises writes so concurrent requests can't double-vote (stand-in for a DB transaction). */
function tx<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = queue.then(async () => {
    const db = await load();
    const out = await fn(db);
    await save(db);
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}

const sha = (v: string) => createHash("sha256").update(v).digest("hex");
const sign = (v: string) => createHmac("sha256", SECRET).update(v).digest("base64url");

async function sessionEmail(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [body, sig] = raw.split(".");
  if (!body || !sig) return null;
  const expected = sign(body);
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  const { email, exp } = JSON.parse(Buffer.from(body, "base64url").toString()) as { email: string; exp: number };
  return exp > Date.now() ? email : null;
}

async function setSession(email: string) {
  const body = Buffer.from(JSON.stringify({ email, exp: Date.now() + 8 * 3600_000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${body}.${sign(body)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 3600,
  });
}

function votingIsOpen(db: DB) {
  const s = db.settings;
  const now = Date.now();
  return (
    s.status === "open" &&
    (!s.votingStartsAt || now >= Date.parse(s.votingStartsAt)) &&
    (!s.votingEndsAt || now < Date.parse(s.votingEndsAt))
  );
}

async function currentEmployee(db: DB) {
  const email = await sessionEmail();
  return email ? db.employees.find((e) => e.email === email && e.isActive) ?? null : null;
}

async function requireAdmin(db: DB, superOnly = false) {
  const email = await sessionEmail();
  const admin = email ? db.admins.find((a) => a.email === email) : null;
  if (!admin || (superOnly && admin.role !== "super_admin")) throw new AppError("FORBIDDEN");
  return admin;
}

function audit(db: DB, actor: string, action: string, details: Record<string, unknown> = {}) {
  db.audit.unshift({ id: randomUUID(), actorEmail: actor, action, details, createdAt: new Date().toISOString() });
}

function assertDraft(db: DB) {
  if (db.settings.status !== "draft") throw new AppError("ROSTER_LOCKED");
}

const resultsVisible = (db: DB, role: AdminRole) => role === "super_admin" || db.settings.status === "closed";

export const demoBackend: Backend = {
  mode: "demo",

  async getPublicSummary() {
    const db = await load();
    const active = db.employees.filter((e) => e.isActive);
    return {
      totalEmployees: active.length,
      totalNominees: active.filter((e) => e.isNominee).length,
      status: db.settings.status,
      votingStartsAt: db.settings.votingStartsAt,
      votingEndsAt: db.settings.votingEndsAt,
      votingOpen: votingIsOpen(db),
      winnerPublished: db.settings.status === "closed" && !!db.settings.winnerPublishedAt,
    };
  },

  async getPublishedWinner() {
    const db = await load();
    const s = db.settings;
    if (s.status !== "closed" || !s.winnerPublishedAt) return null;
    const e = db.employees.find((x) => x.id === s.winnerEmployeeId);
    return e
      ? { id: e.id, fullName: e.fullName, designation: e.designation, department: e.department, photoUrl: e.photoUrl, publishedAt: s.winnerPublishedAt }
      : null;
  },

  async requestCode(rawEmail, audience) {
    const email = normaliseEmail(rawEmail);
    return tx((db) => {
      if (audience === "voter") {
        assertCompanyEmail(email);
        if (!db.employees.some((e) => e.email === email && e.isActive)) throw new AppError("NOT_REGISTERED");
      } else if (!db.admins.some((a) => a.email === email)) {
        throw new AppError("NOT_ADMIN");
      }
      const prev = db.codes.find((c) => c.email === email);
      if (prev && Date.now() - prev.sentAt < 30_000) throw new AppError("RATE_LIMITED");
      const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
      db.codes = db.codes.filter((c) => c.email !== email);
      db.codes.push({ email, hash: sha(code), expires: Date.now() + 10 * 60_000, attempts: 0, sentAt: Date.now() });
      console.info(`[demo] one-time code for ${email}: ${code}`);
      return { demoCode: code };
    });
  },

  async verifyCode(rawEmail, code, audience) {
    const email = normaliseEmail(rawEmail);
    await tx((db) => {
      const entry = db.codes.find((c) => c.email === email);
      if (!entry || entry.expires < Date.now()) throw new AppError("INVALID_CODE");
      if (entry.attempts >= 5) throw new AppError("RATE_LIMITED");
      if (entry.hash !== sha(code)) {
        entry.attempts += 1;
        throw new AppError("INVALID_CODE");
      }
      db.codes = db.codes.filter((c) => c.email !== email);
      if (audience === "voter" && !db.employees.some((e) => e.email === email && e.isActive)) throw new AppError("NOT_REGISTERED");
      if (audience === "admin" && !db.admins.some((a) => a.email === email)) throw new AppError("NOT_ADMIN");
    });
    await setSession(email);
  },

  async listVoterNames() {
    const db = await load();
    return db.employees
      .filter((e) => e.isActive)
      .map(({ id, fullName, department }) => ({ id, fullName, department }))
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  },

  async signInByName(employeeId, pin) {
    // Demo only: every PIN is 123456.
    if (pin !== "123456") throw new AppError("BAD_PIN");
    const db = await load();
    const e = db.employees.find((x) => x.id === employeeId && x.isActive);
    if (!e) throw new AppError("NOT_REGISTERED");
    await setSession(e.email);
  },

  async signInByEmail(rawEmail) {
    const email = normaliseEmail(rawEmail);
    const db = await load();
    if (!db.employees.some((e) => e.email === email && e.isActive)) throw new AppError("NOT_REGISTERED");
    await setSession(email);
  },

  async signInAdmin(rawEmail, password) {
    const email = normaliseEmail(rawEmail);
    const db = await load();
    // Demo only: any non-empty password works for a listed admin.
    if (!password || !db.admins.some((a) => a.email === email)) throw new AppError("BAD_LOGIN");
    await setSession(email);
  },

  async signOut() {
    (await cookies()).delete(COOKIE);
  },

  async getVoter() {
    const db = await load();
    const e = await currentEmployee(db);
    return e ? { employeeId: e.id, fullName: e.fullName, hasVoted: db.receipts.some((r) => r.employeeId === e.id) } : null;
  },

  async getAdmin() {
    const email = await sessionEmail();
    if (!email) return null;
    const db = await load();
    const a = db.admins.find((x) => x.email === email);
    return a ? { userId: a.email, email: a.email, role: a.role } : null;
  },

  async getBallotNominees() {
    const db = await load();
    if (!(await currentEmployee(db))) throw new AppError("NOT_REGISTERED");
    return db.employees
      .filter((e) => e.isActive && e.isNominee)
      .map(({ id, fullName, designation, department, joiningDate, photoUrl }) => ({ id, fullName, designation, department, joiningDate, photoUrl }));
  },

  async castVote(nomineeId) {
    const email = await sessionEmail();
    await tx((db) => {
      const voter = db.employees.find((e) => e.email === email && e.isActive);
      if (!voter) throw new AppError("NOT_REGISTERED");
      if (!votingIsOpen(db)) throw new AppError("VOTING_CLOSED");
      if (voter.id === nomineeId) throw new AppError("SELF_VOTE");
      if (!db.employees.some((e) => e.id === nomineeId && e.isNominee && e.isActive)) throw new AppError("INVALID_NOMINEE");
      if (db.receipts.some((r) => r.employeeId === voter.id)) throw new AppError("ALREADY_VOTED");
      db.receipts.push({ employeeId: voter.id, votedAt: new Date().toISOString() });
      // Insert at a random position so ballot order reveals nothing.
      db.ballots.splice(randomInt(0, db.ballots.length + 1), 0, { id: randomUUID(), nomineeId });
    });
  },

  admin: {
    async overview() {
      const db = await load();
      const admin = await requireAdmin(db);
      const active = db.employees.filter((e) => e.isActive);
      return {
        totalEmployees: active.length,
        totalNominees: active.filter((e) => e.isNominee).length,
        totalVotes: db.receipts.length,
        status: db.settings.status,
        votingStartsAt: db.settings.votingStartsAt,
        votingEndsAt: db.settings.votingEndsAt,
        votingOpen: votingIsOpen(db),
        winnerEmployeeId: db.settings.winnerEmployeeId,
        winnerPublishedAt: db.settings.winnerPublishedAt,
        resultsVisible: resultsVisible(db, admin.role),
      };
    },

    async results() {
      const db = await load();
      const admin = await requireAdmin(db);
      if (!resultsVisible(db, admin.role)) throw new AppError("RESULTS_SEALED");
      return db.employees
        .filter((e) => e.isNominee)
        .map((e) => ({
          nomineeId: e.id,
          fullName: e.fullName,
          designation: e.designation,
          department: e.department,
          photoUrl: e.photoUrl,
          votes: db.ballots.filter((b) => b.nomineeId === e.id).length,
        }))
        .sort((a, b) => b.votes - a.votes || a.fullName.localeCompare(b.fullName));
    },

    async participation() {
      const db = await load();
      await requireAdmin(db);
      const days = new Map<string, number>();
      db.receipts.forEach((r) => days.set(r.votedAt.slice(0, 10), (days.get(r.votedAt.slice(0, 10)) ?? 0) + 1));
      const voted = new Set(db.receipts.map((r) => r.employeeId));
      const depts = new Map<string, { voted: number; total: number }>();
      db.employees.filter((e) => e.isActive).forEach((e) => {
        const d = depts.get(e.department) ?? { voted: 0, total: 0 };
        d.total += 1;
        if (voted.has(e.id)) d.voted += 1;
        depts.set(e.department, d);
      });
      return {
        byDay: [...days].map(([day, v]) => ({ day, voted: v })).sort((a, b) => a.day.localeCompare(b.day)),
        byDepartment: [...depts].map(([department, d]) => ({ department, ...d })).sort((a, b) => b.total - a.total),
      };
    },

    async listEmployees() {
      const db = await load();
      await requireAdmin(db);
      return [...db.employees].sort((a, b) => a.fullName.localeCompare(b.fullName));
    },

    async createEmployee(input) {
      const actor = await sessionEmail();
      return tx(async (db) => {
        await requireAdmin(db);
        assertDraft(db);
        const email = normaliseEmail(input.email);
        if (db.employees.some((e) => e.email === email)) throw new AppError("DUPLICATE_EMAIL");
        const emp: Employee = { ...input, email, id: randomUUID(), photoUrl: input.photoUrl ?? null };
        db.employees.push(emp);
        audit(db, actor!, "employee.insert", { employee_id: emp.id, name: emp.fullName });
        return emp;
      });
    },

    async updateEmployee(id, input) {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db);
        assertDraft(db);
        const emp = db.employees.find((e) => e.id === id);
        if (!emp) throw new AppError("FORBIDDEN");
        const email = normaliseEmail(input.email);
        if (db.employees.some((e) => e.email === email && e.id !== id)) throw new AppError("DUPLICATE_EMAIL");
        const next: Employee = { ...emp, ...input, email, photoUrl: input.photoUrl === undefined ? emp.photoUrl : input.photoUrl };
        const changes = Object.fromEntries(
          (Object.keys(next) as (keyof Employee)[])
            .filter((k) => next[k] !== emp[k])
            .map((k) => [k, { from: emp[k], to: next[k] }]),
        );
        Object.assign(emp, next);
        audit(db, actor!, "employee.update", { employee_id: id, name: emp.fullName, changes });
      });
    },

    async deleteEmployee(id) {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db);
        assertDraft(db);
        const emp = db.employees.find((e) => e.id === id);
        if (!emp) throw new AppError("FORBIDDEN");
        db.employees = db.employees.filter((e) => e.id !== id);
        audit(db, actor!, "employee.delete", { employee_id: id, name: emp.fullName });
      });
    },

    async uploadPhoto(id, file) {
      const actor = await sessionEmail();
      return tx(async (db) => {
        await requireAdmin(db);
        assertDraft(db);
        const emp = db.employees.find((e) => e.id === id);
        if (!emp) throw new AppError("FORBIDDEN");
        const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
        const dir = path.join(process.cwd(), "public", "uploads");
        await fs.mkdir(dir, { recursive: true });
        const name = `${id}-${Date.now()}.${ext}`;
        await fs.writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
        emp.photoUrl = `/uploads/${name}`;
        audit(db, actor!, "employee.photo_uploaded", { employee_id: id, name: emp.fullName });
        return emp.photoUrl;
      });
    },

    async importEmployees(rows) {
      const actor = await sessionEmail();
      return tx(async (db) => {
        await requireAdmin(db);
        assertDraft(db);
        let created = 0;
        let updated = 0;
        for (const r of rows) {
          const email = normaliseEmail(r.email);
          const existing = db.employees.find((e) => e.email === email);
          if (existing) {
            Object.assign(existing, { ...r, email, photoUrl: r.photoUrl || existing.photoUrl });
            updated++;
          } else {
            db.employees.push({ ...r, email, id: randomUUID(), photoUrl: r.photoUrl || null });
            created++;
          }
        }
        audit(db, actor!, "employees.csv_imported", { created, updated });
        return { created, updated };
      });
    },

    async updateWindow(startsAt, endsAt) {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db);
        if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) throw new AppError("INVALID_WINDOW");
        db.settings.votingStartsAt = startsAt;
        db.settings.votingEndsAt = endsAt;
        audit(db, actor!, "election.window_updated", { starts_at: startsAt, ends_at: endsAt });
      });
    },

    async setStatus(status) {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db);
        const s = db.settings;
        if (s.status === status) return;
        if (status === "draft" && db.receipts.length) throw new AppError("VOTES_ALREADY_CAST");
        if (s.winnerPublishedAt) throw new AppError("WINNER_ALREADY_PUBLISHED");
        if (status === "open" && !db.employees.some((e) => e.isNominee && e.isActive)) throw new AppError("NO_NOMINEES");
        audit(db, actor!, "election.status_changed", { from: s.status, to: status });
        s.status = status;
      });
    },

    async publishWinner(employeeId) {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db);
        if (db.settings.status !== "closed") throw new AppError("VOTING_NOT_CLOSED");
        const e = db.employees.find((x) => x.id === employeeId && x.isNominee);
        if (!e) throw new AppError("INVALID_NOMINEE");
        db.settings.winnerEmployeeId = e.id;
        db.settings.winnerPublishedAt = new Date().toISOString();
        audit(db, actor!, "winner.published", { employee_id: e.id, name: e.fullName });
      });
    },

    async unpublishWinner() {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db, true);
        db.settings.winnerEmployeeId = null;
        db.settings.winnerPublishedAt = null;
        audit(db, actor!, "winner.unpublished");
      });
    },

    async audit(limit = 200) {
      const db = await load();
      await requireAdmin(db);
      return db.audit.slice(0, limit);
    },

    async log(action, details = {}) {
      const actor = await sessionEmail();
      await tx(async (db) => {
        await requireAdmin(db);
        audit(db, actor!, action, details);
      });
    },
  },
};
