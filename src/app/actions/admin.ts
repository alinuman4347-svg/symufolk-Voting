"use server";

import Papa from "papaparse";
import { revalidatePath } from "next/cache";
import { backend } from "@/lib/backend";
import { run } from "@/lib/action";
import { AppError, type ElectionStatus, type EmployeeInput } from "@/lib/types";
import { employeeSchema, parseCsvRow, uuidSchema } from "@/lib/validation";

async function requireAdmin() {
  const admin = await backend.getAdmin();
  if (!admin) throw new AppError("FORBIDDEN");
  return admin;
}

const refresh = () => revalidatePath("/admin", "layout");

export async function saveEmployeeAction(id: string | null, input: EmployeeInput) {
  return run(async () => {
    await requireAdmin();
    const parsed = employeeSchema.safeParse(input);
    if (!parsed.success) throw new AppError("INVALID_INPUT", parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    const { photoUrl: _ignored, ...data } = parsed.data;
    void _ignored;
    if (id) {
      if (!uuidSchema.safeParse(id).success) throw new AppError("INVALID_INPUT");
      await backend.admin.updateEmployee(id, data);
    } else {
      const created = await backend.admin.createEmployee(data);
      id = created.id;
    }
    refresh();
    return { id };
  }, "Employee saved");
}

export async function deleteEmployeeAction(id: string) {
  return run(async () => {
    await requireAdmin();
    if (!uuidSchema.safeParse(id).success) throw new AppError("INVALID_INPUT");
    await backend.admin.deleteEmployee(id);
    refresh();
  }, "Employee removed");
}

const MAX_PHOTO = 4 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export async function uploadPhotoAction(formData: FormData) {
  return run(async () => {
    await requireAdmin();
    const id = String(formData.get("id") ?? "");
    const file = formData.get("photo");
    if (!uuidSchema.safeParse(id).success || !(file instanceof File)) throw new AppError("INVALID_INPUT");
    if (!PHOTO_TYPES.includes(file.type)) throw new AppError("INVALID_INPUT", "Upload a JPG, PNG or WebP image.");
    if (file.size > MAX_PHOTO) throw new AppError("INVALID_INPUT", "Photos must be 4 MB or smaller.");
    const url = await backend.admin.uploadPhoto(id, file);
    refresh();
    return { url };
  }, "Photo updated");
}

export async function importCsvAction(csv: string) {
  return run(async () => {
    await requireAdmin();
    if (typeof csv !== "string" || csv.length > 1_000_000) throw new AppError("INVALID_INPUT", "CSV is too large.");
    const parsed = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true });
    const rows: EmployeeInput[] = [];
    const problems: string[] = [];
    const seen = new Set<string>();
    parsed.data.forEach((raw, i) => {
      const r = parseCsvRow(raw);
      if (!r.success) {
        problems.push(`Row ${i + 2}: ${r.error.issues.map((x) => x.path.join(".")).join(", ")} invalid`);
      } else if (seen.has(r.data.email)) {
        problems.push(`Row ${i + 2}: duplicate email ${r.data.email}`);
      } else {
        seen.add(r.data.email);
        rows.push({ ...r.data, photoUrl: r.data.photoUrl ?? null });
      }
    });
    if (problems.length) throw new AppError("INVALID_INPUT", problems.slice(0, 6).join(" · ") + (problems.length > 6 ? ` · +${problems.length - 6} more` : ""));
    if (!rows.length) throw new AppError("INVALID_INPUT", "The CSV has no employee rows.");
    const result = await backend.admin.importEmployees(rows);
    if (backend.mode === "supabase") await backend.admin.log("employees.csv_imported", result);
    refresh();
    return result;
  });
}

export async function updateWindowAction(startsAt: string | null, endsAt: string | null) {
  return run(async () => {
    await requireAdmin();
    const iso = (v: string | null) => {
      if (!v) return null;
      const t = Date.parse(v);
      if (Number.isNaN(t)) throw new AppError("INVALID_INPUT");
      return new Date(t).toISOString();
    };
    await backend.admin.updateWindow(iso(startsAt), iso(endsAt));
    refresh();
    revalidatePath("/");
  }, "Voting window saved");
}

export async function setStatusAction(status: ElectionStatus) {
  return run(async () => {
    await requireAdmin();
    if (!["draft", "open", "closed"].includes(status)) throw new AppError("INVALID_INPUT");
    await backend.admin.setStatus(status);
    refresh();
    revalidatePath("/");
  }, status === "open" ? "Voting is now open" : status === "closed" ? "Voting is now closed" : "Election returned to draft");
}

export async function publishWinnerAction(employeeId: string) {
  return run(async () => {
    await requireAdmin();
    if (!uuidSchema.safeParse(employeeId).success) throw new AppError("INVALID_INPUT");
    await backend.admin.publishWinner(employeeId);
    refresh();
    revalidatePath("/");
    revalidatePath("/winner");
  }, "Winner published");
}

export async function unpublishWinnerAction() {
  return run(async () => {
    await requireAdmin();
    await backend.admin.unpublishWinner();
    refresh();
    revalidatePath("/winner");
  }, "Winner unpublished");
}
