import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { portalApi } from "../learn/api";
import Icon from "../learn/components/Icon";
import { useConfirm, useToast } from "../learn/components/Feedback";
import { EmptyState, PageHeader, Segmented, Toggle, timeAgo } from "../learn/components/ui";
import { KIND_META } from "./files";

export default function AdminNotes() {
  const toast = useToast();
  const confirm = useConfirm();
  const [notes, setNotes] = useState(null);
  const [filter, setFilter] = useState("all");

  const load = () =>
    portalApi.get("/notes").then(({ data }) => setNotes(data.data)).catch(() => toast.error("Could not load notes"));

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const counts = useMemo(() => {
    const list = notes || [];
    return { all: list.length, published: list.filter((n) => n.isPublished).length, draft: list.filter((n) => !n.isPublished).length };
  }, [notes]);

  const shown = (notes || []).filter((n) => filter === "all" || (filter === "published" ? n.isPublished : !n.isPublished));

  const togglePublish = async (n) => {
    try {
      await portalApi.patch(`/notes/${n._id}/publish`, { isPublished: !n.isPublished });
      toast.success(n.isPublished ? "Note hidden from students" : "Note published");
      load();
    } catch (err) { toast.error(err.response?.data?.message || "Could not update note"); }
  };

  const remove = async (n) => {
    const ok = await confirm({ title: `Delete “${n.title}”?`, body: "The note and its uploaded files are permanently removed.", confirmLabel: "Delete note", danger: true });
    if (!ok) return;
    try { await portalApi.delete(`/notes/${n._id}`); toast.success("Note deleted"); load(); }
    catch (err) { toast.error(err.response?.data?.message || "Could not delete note"); }
  };

  return (
    <div className="page space-y-6">
      <PageHeader
        eyebrow="Notes"
        title="Notes"
        subtitle="Write notes, add pictures and upload PDFs or PowerPoint slides for your students."
        actions={<Link to="/admin/notes/new" className="btn-primary"><Icon name="plus" size={17} /> New note</Link>}
      />

      <Segmented value={filter} onChange={setFilter} options={[
        { value: "all", label: "All", count: counts.all },
        { value: "published", label: "Published", count: counts.published },
        { value: "draft", label: "Drafts", count: counts.draft },
      ]} />

      {notes === null ? (
        <div className="skeleton h-48" />
      ) : shown.length === 0 ? (
        <EmptyState icon="note" title={notes.length ? "Nothing here" : "No notes yet"} body={notes.length ? "No notes in this view." : "Create your first note to share study material."}
          action={!notes.length && <Link to="/admin/notes/new" className="btn-primary btn-sm">New note</Link>} />
      ) : (
        <div className="card divide-y divide-line overflow-hidden">
          {shown.map((n) => (
            <div key={n._id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 sm:px-5 py-4">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-brand-soft text-brand-strong shrink-0"><Icon name="note" size={20} /></span>
              <div className="min-w-0 flex-1 basis-56">
                <Link to={`/admin/notes/${n._id}/edit`} className="font-semibold text-ink hover:text-brand-strong transition-colors line-clamp-1">
                  {n.pinned && <Icon name="pin" size={13} className="inline mr-1 text-gold" />}{n.title}
                </Link>
                <p className="text-xs text-faint mt-0.5 flex flex-wrap items-center gap-x-2">
                  {n.course?.name && <span>{n.course.name}</span>}
                  {n.batches?.length > 0 && <span>Batches: {n.batches.join(", ")}</span>}
                  <span>Updated {timeAgo(n.updatedAt)}</span>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {[...new Set((n.attachments || []).map((a) => a.kind))].map((k) => (
                  <span key={k} className={`grid place-items-center w-6 h-6 rounded-md ${KIND_META[k]?.tone}`} title={KIND_META[k]?.label}><Icon name={KIND_META[k]?.icon || "file"} size={13} /></span>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Toggle checked={n.isPublished} onChange={() => togglePublish(n)} label={`Publish ${n.title}`} />
                {n.isPublished ? "Published" : "Draft"}
              </label>
              <div className="flex items-center gap-1">
                <Link to={`/admin/notes/${n._id}/edit`} aria-label={`Edit ${n.title}`} className="grid place-items-center w-9 h-9 rounded-lg text-muted hover:text-ink hover:bg-sunk transition"><Icon name="edit" size={17} /></Link>
                <button onClick={() => remove(n)} aria-label={`Delete ${n.title}`} className="grid place-items-center w-9 h-9 rounded-lg text-faint hover:text-bad hover:bg-bad-soft transition"><Icon name="trash" size={17} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
