import { z } from "zod";
import { AppError } from "@/lib/types";

export const normaliseEmail = (raw: string) => raw.trim().toLowerCase();

export function allowedDomains(): string[] {
  return (process.env.ALLOWED_EMAIL_DOMAINS ?? "symufolk.com")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function assertCompanyEmail(email: string) {
  if (!z.string().email().safeParse(email).success) throw new AppError("INVALID_DOMAIN");
  const domain = email.split("@")[1];
  if (!allowedDomains().includes(domain)) throw new AppError("INVALID_DOMAIN");
}

export const codeSchema = z.string().regex(/^\d{6}$/);
export const uuidSchema = z.string().uuid();

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid date");

export const employeeSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(200),
  designation: z.string().trim().min(2).max(120),
  department: z.string().trim().min(2).max(120),
  joiningDate: dateString,
  isNominee: z.boolean(),
  isActive: z.boolean(),
  photoUrl: z.string().max(500).nullable().optional(),
});

const truthy = (v: unknown) => ["true", "yes", "y", "1"].includes(String(v ?? "").trim().toLowerCase());

/** Accepts flexible CSV headers: full_name/name, email, designation/title, department, joining_date, is_nominee/eligible, photo_url. */
export function parseCsvRow(row: Record<string, string>) {
  const pick = (...keys: string[]) => {
    for (const k of keys) {
      const hit = Object.keys(row).find((h) => h.trim().toLowerCase().replace(/[\s-]+/g, "_") === k);
      if (hit && row[hit] != null && String(row[hit]).trim() !== "") return String(row[hit]).trim();
    }
    return "";
  };
  return employeeSchema.safeParse({
    fullName: pick("full_name", "name"),
    email: pick("email", "company_email"),
    designation: pick("designation", "title", "job_title", "role"),
    department: pick("department", "team"),
    joiningDate: pick("joining_date", "joined", "join_date", "start_date"),
    isNominee: truthy(pick("is_nominee", "nominee", "eligible")),
    isActive: pick("is_active", "active") === "" ? true : truthy(pick("is_active", "active")),
    photoUrl: pick("photo_url", "photo") || null,
  });
}
