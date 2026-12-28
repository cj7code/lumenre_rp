/**
 * ==========================================================
 * pages/PromoteStudents.jsx          (route: /admin/promote)
 * ----------------------------------------------------------
 * Move a class to the next term without re-uploading anyone.
 *
 *  1. Pick the class (year + semester, optionally one batch)
 *  2. Untick anyone who is deferred or repeating: they stay put
 *  3. Choose where the rest go (next term is pre-selected)
 *  4. Promote. An Undo button appears straight after.
 *
 * A deferred student catches up later: open the same screen on
 * their old term, tick only them, and move them forward.
 * Result slips already uploaded are not affected.
 * ==========================================================
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { portalApi } from "../learn/api";
import Icon from "../learn/components/Icon";
import { useConfirm, useToast } from "../learn/components/Feedback";
import { EmptyState, PageHeader } from "../learn/components/ui";

const TERMS = [];
[1, 2, 3].forEach((year) => [1, 2].forEach((semester) => TERMS.push({ year, semester })));

const key = (t) => `${t.year}-${t.semester}`;
const label = (t) => `Year ${t.year} · Semester ${t.semester}`;
const parse = (k) => { const [year, semester] = k.split("-").map(Number); return { year, semester }; };

// Semester 1 -> 2 of the same year, semester 2 -> semester 1 of the next year
const nextTerm = (t) => (t.semester === 1 ? { year: t.year, semester: 2 } : t.year < 3 ? { year: t.year + 1, semester: 1 } : null);

export default function PromoteStudents() {
  const toast = useToast();
  const confirm = useConfirm();

  const [from, setFrom] = useState("1-1");
  const [to, setTo] = useState("1-2");
  const [batch, setBatch] = useState("");
  const [search, setSearch] = useState("");
  const [students, setStudents] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState(null); // the move that can be undone

  const fromTerm = parse(from);
  const isFinal = fromTerm.year === 3 && fromTerm.semester === 2;

  // Default destination follows the chosen class
  useEffect(() => {
    const n = nextTerm(parse(from));
    setTo(n ? key(n) : "graduate");
  }, [from]);

  const load = useCallback(async () => {
    setStudents(null);
    try {
      const t = parse(from);
      const { data } = await portalApi.get("/students/admin/all", { params: { year: t.year, semester: t.semester, limit: 3000 } });
      const list = data.data || [];
      setStudents(list);
      // everyone active is ticked; inactive students start unticked
      setSelected(new Set(list.filter((s) => s.isActive).map((s) => s._id)));
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not load students");
      setStudents([]);
    }
  }, [from]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); setBatch(""); setSearch(""); }, [load]);

  const batches = useMemo(() => [...new Set((students || []).map((s) => s.batch).filter(Boolean))].sort(), [students]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (students || []).filter(
      (s) => (!batch || s.batch === batch) && (!q || s.fullName.toLowerCase().includes(q) || s.studentId.toLowerCase().includes(q))
    );
  }, [students, batch, search]);

  const toggle = (id) => setSelected((cur) => { const n = new Set(cur); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const setMany = (list, on) => setSelected((cur) => { const n = new Set(cur); list.forEach((s) => (on ? n.add(s._id) : n.delete(s._id))); return n; });

  const picked = shown.filter((s) => selected.has(s._id));
  const staying = shown.length - picked.length;
  const graduate = to === "graduate";
  const destLabel = graduate ? "Graduated" : label(parse(to));

  const send = async (payload) => (await portalApi.post("/students/promote", payload)).data.data;

  const promote = async () => {
    if (!picked.length) return toast.error("Tick at least one student to move");
    const ok = await confirm({
      title: graduate ? `Graduate ${picked.length} student${picked.length === 1 ? "" : "s"}?` : `Move ${picked.length} student${picked.length === 1 ? "" : "s"} to ${destLabel}?`,
      body: graduate
        ? "Their portal access is switched off. You can switch it back on from the Students page."
        : `${staying > 0 ? `${staying} student${staying === 1 ? " stays" : "s stay"} in ${label(fromTerm)}. ` : ""}You can undo this straight afterwards.`,
      confirmLabel: graduate ? "Graduate" : "Move students",
      danger: graduate,
    });
    if (!ok) return;

    setBusy(true);
    try {
      const ids = picked.map((s) => s._id);
      const res = await send({ from: fromTerm, to: graduate ? undefined : parse(to), graduate, studentIds: ids });
      setLast({ ids, from: fromTerm, to: graduate ? null : parse(to), graduate, moved: res.moved });
      toast.success(`${res.moved} student${res.moved === 1 ? "" : "s"} moved to ${destLabel}`);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not move the students");
    } finally {
      setBusy(false);
    }
  };

  const undo = async () => {
    if (!last) return;
    setBusy(true);
    try {
      if (last.graduate) {
        await portalApi.patch("/students/bulk/status", { studentIds: last.ids, status: true });
      } else {
        await send({ from: last.to, to: last.from, studentIds: last.ids });
      }
      toast.success("Move undone");
      setLast(null);
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not undo");
    } finally {
      setBusy(false);
    }
  };

  const allShownTicked = shown.length > 0 && picked.length === shown.length;

  return (
    <div className="page space-y-6">
      <PageHeader
        eyebrow="Students"
        title="Promote students"
        subtitle="Move a class to the next term in one step. Untick anyone who is deferred or repeating and they stay where they are. No re-uploading needed."
      />

      {last && (
        <div className="card flex flex-wrap items-center gap-3 border-good/40 bg-good-soft px-4 py-3">
          <Icon name="checkCircle" size={20} className="text-good" />
          <p className="min-w-0 flex-1 text-sm text-ink">
            <strong>{last.moved}</strong> student{last.moved === 1 ? "" : "s"} moved to <strong>{last.graduate ? "Graduated" : label(last.to)}</strong>.
          </p>
          <button onClick={undo} disabled={busy} className="btn-secondary btn-sm"><Icon name="retry" size={14} /> Undo</button>
          <button onClick={() => setLast(null)} aria-label="Dismiss" className="grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-white/40"><Icon name="x" size={16} /></button>
        </div>
      )}

      {/* 1. Choose the class */}
      <section className="card p-5 space-y-4">
        <h2 className="font-display text-base font-bold text-ink"><span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-strong">1</span>Choose the class</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <span className="field-label">Current term</span>
            <select className="input" value={from} onChange={(e) => setFrom(e.target.value)}>
              {TERMS.map((t) => <option key={key(t)} value={key(t)}>{label(t)}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Batch (optional)</span>
            <select className="input" value={batch} onChange={(e) => setBatch(e.target.value)} disabled={!batches.length}>
              <option value="">{batches.length ? "All batches" : "No batches set"}</option>
              {batches.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Find a student</span>
            <input className="input" placeholder="Name or student ID" value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>
      </section>

      {/* 2. Tick who moves */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-4">
          <h2 className="font-display text-base font-bold text-ink"><span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-strong">2</span>Who is moving?</h2>
          <span className="chip-brand">{picked.length} moving</span>
          {staying > 0 && <span className="chip-warm">{staying} staying</span>}
          <div className="ml-auto flex gap-2">
            <button className="btn-secondary btn-sm" onClick={() => setMany(shown, !allShownTicked)} disabled={!shown.length}>{allShownTicked ? "Untick all" : "Tick all"}</button>
          </div>
        </div>

        {students === null ? (
          <div className="skeleton m-5 h-40" />
        ) : shown.length === 0 ? (
          <div className="p-5"><EmptyState icon="users" title={students.length ? "No one matches" : `No students in ${label(fromTerm)}`} body={students.length ? "Change the batch or search." : "Pick a different current term."} /></div>
        ) : (
          <ul className="max-h-[28rem] divide-y divide-line overflow-auto">
            {shown.map((s) => {
              const on = selected.has(s._id);
              return (
                <li key={s._id}>
                  <label className={`flex cursor-pointer items-center gap-3 px-5 py-3 transition-colors hover:bg-sunk/60 ${on ? "" : "opacity-60"}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(s._id)} className="h-4 w-4 shrink-0 accent-[rgb(var(--brand))]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">{s.fullName}</span>
                      <span className="block truncate text-xs text-faint">{s.studentId}{s.batch ? ` · ${s.batch}` : ""}</span>
                    </span>
                    {!s.isActive && <span className="chip-mute">Inactive</span>}
                    {!on && <span className="chip-warm">Stays in {label(fromTerm)}</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 3. Destination + go */}
      <section className="card p-5">
        <h2 className="font-display text-base font-bold text-ink"><span className="mr-2 inline-grid h-6 w-6 place-items-center rounded-full bg-brand-soft text-xs text-brand-strong">3</span>Move to</h2>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="block min-w-[14rem]">
            <span className="field-label">New term</span>
            <select className="input" value={to} onChange={(e) => setTo(e.target.value)}>
              {TERMS.filter((t) => key(t) !== from).map((t) => <option key={key(t)} value={key(t)}>{label(t)}</option>)}
              {isFinal && <option value="graduate">Graduate (switch off portal access)</option>}
            </select>
          </label>
          <button onClick={promote} disabled={busy || !picked.length} className="btn-primary">
            {busy ? "Working…" : graduate ? `Graduate ${picked.length}` : `Promote ${picked.length} student${picked.length === 1 ? "" : "s"}`}
          </button>
        </div>
        <p className="mt-4 text-sm text-muted">
          {picked.length > 0
            ? <>{picked.length} will move from <strong className="text-ink">{label(fromTerm)}</strong> to <strong className="text-ink">{destLabel}</strong>{staying > 0 ? <>; {staying} will stay.</> : "."}</>
            : "Tick the students who are moving."}
          {" "}Result slips already uploaded stay with each student.
        </p>
        <p className="mt-2 text-xs text-faint">
          Deferred students: leave them unticked now. When they are ready, choose their old term above, tick only them and move them forward. To move someone back a term, pick their term and choose the earlier term as the destination.
        </p>
      </section>
    </div>
  );
}