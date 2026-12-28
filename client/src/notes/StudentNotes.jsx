import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { portalApi } from "../learn/api";
import Icon from "../learn/components/Icon";
import { EmptyState, ErrorState, PageHeader, Segmented, timeAgo } from "../learn/components/ui";
import { KIND_META } from "./files";

export default function StudentNotes() {
  const [notes, setNotes] = useState(null);
  const [error, setError] = useState("");
  const [course, setCourse] = useState("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    portalApi
      .get("/notes")
      .then(({ data }) => setNotes(data.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load notes"));
  }, []);

  const courses = useMemo(() => {
    const map = new Map();
    (notes || []).forEach((n) => n.course && map.set(n.course._id, n.course.name));
    return [...map].map(([value, label]) => ({ value, label }));
  }, [notes]);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (notes || []).filter(
      (n) =>
        (course === "all" || n.course?._id === course) &&
        (!t || n.title.toLowerCase().includes(t) || (n.summary || "").toLowerCase().includes(t))
    );
  }, [notes, course, q]);

  if (error) return <ErrorState message={error} />;

  return (
    <div className="page space-y-6">
      <PageHeader eyebrow="Study" title="Notes" subtitle="Lecture notes, slides and handouts shared by your instructors." />

      {notes === null ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-40" />)}</div>
      ) : notes.length === 0 ? (
        <EmptyState icon="note" title="No notes yet" body="Notes your instructors publish will appear here." />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[14rem] max-w-md">
              <Icon name="search" size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint pointer-events-none" />
              <input className="input !rounded-full !pl-10" placeholder="Search notes…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" />
            </div>
            {courses.length > 0 && (
              <Segmented value={course} onChange={setCourse} options={[{ value: "all", label: "All" }, ...courses]} />
            )}
          </div>

          {shown.length === 0 ? (
            <EmptyState icon="search" title="No notes match" body="Try a different word or filter." />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
              {shown.map((n) => {
                const kinds = [...new Set((n.attachments || []).map((a) => a.kind))];
                return (
                  <Link key={n._id} to={`/student/notes/${n._id}`} className="card card-hover p-5 flex flex-col group">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="grid place-items-center w-9 h-9 rounded-xl bg-brand-soft text-brand-strong"><Icon name="note" size={18} /></span>
                      {n.pinned && <span className="chip-gold"><Icon name="pin" size={12} /> Pinned</span>}
                      {n.course && <span className="chip-brand ml-auto truncate max-w-[9rem]">{n.course.name}</span>}
                    </div>
                    <h3 className="font-display font-bold text-ink leading-snug group-hover:text-brand-strong transition-colors">{n.title}</h3>
                    {n.summary && <p className="text-sm text-muted mt-1.5 line-clamp-2 leading-relaxed">{n.summary}</p>}
                    <div className="mt-auto pt-4 flex items-center gap-2 text-xs text-faint">
                      {kinds.map((k) => (
                        <span key={k} className={`grid place-items-center w-6 h-6 rounded-md ${KIND_META[k]?.tone}`} title={KIND_META[k]?.label}>
                          <Icon name={KIND_META[k]?.icon || "file"} size={13} />
                        </span>
                      ))}
                      <span className="ml-auto">{timeAgo(n.updatedAt)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
