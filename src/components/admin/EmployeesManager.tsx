"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { deleteEmployeeAction, importCsvAction, saveEmployeeAction, uploadPhotoAction } from "@/app/actions/admin";
import { Modal } from "@/components/Modal";
import { Portrait } from "@/components/Portrait";
import { Spinner } from "@/components/VerifyForm";
import type { Employee, EmployeeInput } from "@/lib/types";
import { Notice } from "./ui";

const blank: EmployeeInput = { fullName: "", email: "", designation: "", department: "", joiningDate: "", isNominee: false, isActive: true };
const TEMPLATE = "full_name,email,designation,department,joining_date,is_nominee,photo_url\nJane Doe,jane.doe@symufolk.com,Data Engineer,Data Engineering,2024-05-01,false,\n";

function yearsAt(date: string) {
  return (Date.now() - Date.parse(date)) / (365.25 * 86_400_000);
}

export function EmployeesManager({ employees, locked }: { employees: Employee[]; locked: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "nominees" | "voters">("all");
  const [editing, setEditing] = useState<Employee | "new" | null>(null);
  const [deleting, setDeleting] = useState<Employee | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const rows = useMemo(
    () =>
      employees.filter(
        (e) =>
          (filter === "all" || (filter === "nominees" ? e.isNominee : !e.isNominee)) &&
          `${e.fullName} ${e.email} ${e.department} ${e.designation}`.toLowerCase().includes(q.toLowerCase()),
      ),
    [employees, q, filter],
  );

  const flash = (tone: "success" | "error", text: string) => {
    setNotice({ tone, text });
    setTimeout(() => setNotice(null), 6000);
  };

  const onCsv = (file: File) =>
    start(async () => {
      if (file.size > 1_000_000) return flash("error", "CSV is too large (max 1 MB).");
      const res = await importCsvAction(await file.text());
      if (fileRef.current) fileRef.current.value = "";
      if (!res.ok) return flash("error", res.error);
      flash("success", `Import complete: ${res.data!.created} added, ${res.data!.updated} updated.`);
      router.refresh();
    });

  const confirmDelete = () =>
    start(async () => {
      const res = await deleteEmployeeAction(deleting!.id);
      setDeleting(null);
      if (!res.ok) return flash("error", res.error);
      flash("success", `${deleting!.fullName} was removed.`);
      router.refresh();
    });

  return (
    <div className="space-y-5">
      {locked && <Notice tone="info">Voting has opened, so the roster is locked. Return the election to draft (only possible before any votes) to make changes.</Notice>}
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-3 sm:flex-row">
          <label className="sr-only" htmlFor="emp-search">Search employees</label>
          <input id="emp-search" type="search" placeholder="Search name, email, department…" value={q} onChange={(e) => setQ(e.target.value)} className="field-light sm:max-w-xs" />
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-sm" role="group" aria-label="Filter">
            {(["all", "nominees", "voters"] as const).map((f) => (
              <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 capitalize transition ${filter === f ? "bg-navy text-white" : "text-slate-600 hover:text-slate-900"}`}>
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(TEMPLATE)}`} download="employees-template.csv" className="btn-outline !px-4 !py-2 !text-sm">
            CSV template
          </a>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="sr-only" id="csv" disabled={locked || pending} onChange={(e) => e.target.files?.[0] && onCsv(e.target.files[0])} />
          <label htmlFor="csv" aria-disabled={locked || pending} className={`btn-outline !px-4 !py-2 !text-sm ${locked || pending ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
            {pending ? <Spinner /> : null} Import CSV
          </label>
          <button type="button" disabled={locked} onClick={() => setEditing("new")} className="btn-navy !px-4 !py-2 !text-sm">
            + Add employee
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-slate-200 bg-slate-50/70 text-left text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th scope="col" className="px-5 py-3 font-medium">Employee</th>
                <th scope="col" className="px-3 py-3 font-medium">Designation</th>
                <th scope="col" className="px-3 py-3 font-medium">Department</th>
                <th scope="col" className="px-3 py-3 font-medium">Joined</th>
                <th scope="col" className="px-3 py-3 font-medium">Status</th>
                <th scope="col" className="px-5 py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((e) => (
                <tr key={e.id} className="transition hover:bg-slate-50/60">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <Portrait src={e.photoUrl} name={e.fullName} className="h-10 w-10 shrink-0" rounded="rounded-xl" sizes="40px" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{e.fullName}</p>
                        <p className="truncate text-xs text-slate-500">{e.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-slate-700">{e.designation}</td>
                  <td className="px-3 py-3 text-slate-700">{e.department}</td>
                  <td className="px-3 py-3 text-slate-600 tabular-nums">
                    {new Date(e.joiningDate + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {e.isNominee && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200">Nominee</span>}
                      {!e.isActive && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Inactive</span>}
                      {e.isNominee && yearsAt(e.joiningDate) < 1 && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 ring-1 ring-amber-200">&lt; 1 year</span>}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    <button type="button" onClick={() => setEditing(e)} disabled={locked} className="rounded-lg px-2.5 py-1.5 text-navy hover:bg-navy/5 disabled:opacity-40">Edit</button>
                    <button type="button" onClick={() => setDeleting(e)} disabled={locked} className="rounded-lg px-2.5 py-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40">Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="px-5 py-12 text-center text-sm text-slate-500">No employees match.</p>}
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          {employees.length} employees · {employees.filter((e) => e.isNominee).length} nominees
        </p>
      </div>

      <EmployeeDialog
        key={editing === "new" ? "new" : editing?.id ?? "none"}
        employee={editing}
        onClose={() => setEditing(null)}
        onSaved={(msg) => {
          setEditing(null);
          flash("success", msg);
          router.refresh();
        }}
      />

      <Modal open={!!deleting} onClose={() => !pending && setDeleting(null)} labelledBy="del-title" className="max-w-sm bg-white text-slate-900">
        {deleting && (
          <div className="p-6">
            <h2 id="del-title" className="text-lg font-semibold">Remove {deleting.fullName}?</h2>
            <p className="mt-2 text-sm text-slate-500">They will no longer be able to vote{deleting.isNominee ? " or be voted for" : ""}. This can&apos;t be undone.</p>
            <div className="mt-6 flex justify-end gap-2">
              <button type="button" className="btn-outline !py-2 !text-sm" onClick={() => setDeleting(null)}>Cancel</button>
              <button type="button" className="btn-danger !py-2 !text-sm" onClick={confirmDelete} disabled={pending}>
                {pending ? <Spinner /> : null} Remove
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function EmployeeDialog({ employee, onClose, onSaved }: { employee: Employee | "new" | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const isNew = employee === "new";
  const initial = employee && employee !== "new" ? employee : null;
  const [form, setForm] = useState<EmployeeInput>(initial ? { ...initial } : blank);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(initial?.photoUrl ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof EmployeeInput>(k: K, v: EmployeeInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = () =>
    start(async () => {
      setError(null);
      const res = await saveEmployeeAction(initial?.id ?? null, form);
      if (!res.ok) return setError(res.error);
      if (photo) {
        const fd = new FormData();
        fd.set("id", res.data!.id);
        fd.set("photo", photo);
        const up = await uploadPhotoAction(fd);
        if (!up.ok) return setError(`Saved, but the photo failed: ${up.error}`);
      }
      onSaved(isNew ? `${form.fullName} was added.` : `${form.fullName} was updated.`);
    });

  return (
    <Modal open={!!employee} onClose={() => !pending && onClose()} labelledBy="emp-title" className="max-w-2xl bg-white text-slate-900">
      <form
        className="p-6 sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <h2 id="emp-title" className="text-xl font-semibold">{isNew ? "Add employee" : "Edit employee"}</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-[150px_1fr]">
          <div>
            <Portrait src={preview} name={form.fullName || "New"} className="aspect-[4/5] w-full" sizes="150px" />
            <label className="btn-outline mt-3 w-full cursor-pointer !px-3 !py-2 !text-xs">
              Upload photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (f.size > 4 * 1024 * 1024) return setError("Photos must be 4 MB or smaller.");
                  setPhoto(f);
                  setPreview(URL.createObjectURL(f));
                }}
              />
            </label>
            <p className="mt-1.5 text-center text-[11px] text-slate-400">JPG, PNG or WebP · 4:5 · ≤ 4 MB</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2">
              <input required className="field-light" value={form.fullName} onChange={(e) => set("fullName", e.target.value)} />
            </Field>
            <Field label="Company email" className="sm:col-span-2">
              <input required type="email" className="field-light" value={form.email} onChange={(e) => set("email", e.target.value)} />
            </Field>
            <Field label="Designation">
              <input required className="field-light" value={form.designation} onChange={(e) => set("designation", e.target.value)} />
            </Field>
            <Field label="Department">
              <input required className="field-light" value={form.department} onChange={(e) => set("department", e.target.value)} />
            </Field>
            <Field label="Joining date">
              <input required type="date" className="field-light" value={form.joiningDate} onChange={(e) => set("joiningDate", e.target.value)} />
            </Field>
            <div className="flex flex-col justify-end gap-2 pb-1">
              <Toggle checked={form.isNominee} onChange={(v) => set("isNominee", v)} label="Eligible nominee" />
              <Toggle checked={form.isActive} onChange={(v) => set("isActive", v)} label="Active (can vote)" />
            </div>
            {form.isNominee && form.joiningDate && yearsAt(form.joiningDate) < 1 && (
              <p className="text-xs text-amber-700 sm:col-span-2">Note: this person has been with Symufolk for less than one year.</p>
            )}
          </div>
        </div>
        {error && <div className="mt-5"><Notice tone="error">{error}</Notice></div>}
        <div className="mt-7 flex justify-end gap-2">
          <button type="button" className="btn-outline !py-2.5 !text-sm" onClick={onClose} disabled={pending}>Cancel</button>
          <button type="submit" className="btn-navy !py-2.5 !text-sm" disabled={pending}>
            {pending ? <Spinner /> : null} {isNew ? "Add employee" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-5 w-9 rounded-full transition ${checked ? "bg-brand" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${checked ? "left-[18px]" : "left-0.5"}`} />
      </button>
      {label}
    </label>
  );
}
