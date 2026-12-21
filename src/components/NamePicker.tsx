"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { signInByNameAction } from "@/app/actions/auth";
import { Spinner } from "@/components/VerifyForm";

type Person = { id: string; fullName: string; department: string };

/** Voter sign-in by name: search, pick yourself, continue. */
export function NamePicker({ people }: { people: Person[] }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Person | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? people.filter((p) => p.fullName.toLowerCase().includes(q)) : people;
  }, [people, query]);

  const go = () =>
    selected &&
    start(async () => {
      setError(null);
      const res = await signInByNameAction(selected.id);
      if (!res.ok) return setError(res.error);
      router.replace("/vote");
      router.refresh();
    });

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <div>
        <label htmlFor="name-search" className="mb-2 block text-sm font-medium text-white/70">
          Find your name
        </label>
        <input
          id="name-search"
          type="search"
          autoComplete="off"
          placeholder="Start typing your name…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelected(null);
          }}
          className="field"
        />
      </div>

      <ul role="listbox" aria-label="Team members" className="max-h-64 space-y-1 overflow-y-auto rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
        {matches.length === 0 && <li className="px-3 py-4 text-center text-sm text-white/50">No one by that name on the voter list.</li>}
        {matches.map((p) => {
          const active = selected?.id === p.id;
          return (
            <li key={p.id} role="option" aria-selected={active}>
              <button
                type="button"
                onClick={() => setSelected(p)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                  active ? "bg-brand/15 ring-1 ring-brand/60" : "hover:bg-white/[0.06]"
                }`}
              >
                <span className="text-[15px] font-medium text-white">{p.fullName}</span>
                <span className="truncate text-xs text-white/45">{p.department}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {error && (
        <p role="alert" className="rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </p>
      )}

      <button type="submit" disabled={!selected || pending} className="btn-primary w-full py-3.5">
        {pending ? <Spinner /> : selected ? `Continue as ${selected.fullName.split(" ")[0]}` : "Select your name"}
      </button>
    </form>
  );
}
