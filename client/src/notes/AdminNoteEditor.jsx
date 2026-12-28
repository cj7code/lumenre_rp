import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api, { portalApi } from "../learn/api";
import { useToast } from "../learn/components/Feedback";
import { BackLink, ErrorState, Field, PageHeader, Spinner, Toggle } from "../learn/components/ui";
import MarkdownEditor from "./MarkdownEditor";
import AttachmentManager from "./AttachmentManager";
import CourseUnitPicker from "../learn/components/CourseUnitPicker";
import { splitNote } from "./sections";
import { useNotifyPrompt } from "../learn/components/NotifyDialog";

const MENU = { showIntro: true, showFiles: true, showQuiz: true, hidden: [] };
const EMPTY = { title: "", summary: "", body: "", course: "", topic: "", batchesText: "", isPublished: false, pinned: false, attachments: [], menu: MENU };

// A small labelled checkbox
const MenuCheck = ({ label, checked, onChange, note }) => (
  <label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm text-ink hover:bg-sunk/60">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 shrink-0 accent-[rgb(var(--brand))]" />
    <span className="min-w-0 flex-1 truncate">{label}</span>
    {note && <span className="text-[11px] text-faint">{note}</span>}
  </label>
);

export default function AdminNoteEditor() {
  const { id } = useParams();
  const editing = !!id;
  const navigate = useNavigate();
  const toast = useToast();
  const [askNotify, notifyDialog] = useNotifyPrompt();

  const [form, setForm] = useState(EMPTY);
  const [wasPublished, setWasPublished] = useState(false);   // status when the note was opened
  const [loading, setLoading] = useState(editing);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const fresh = useRef([]); // files uploaded in this session and not saved yet

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setMenu = (patch) => setForm((f) => ({ ...f, menu: { ...f.menu, ...patch } }));
  const detected = useMemo(() => splitNote(form.body), [form.body]);
  const isHidden = (title) => form.menu.hidden.some((h) => h.toLowerCase() === title.toLowerCase());
  const toggleSection = (title, listed) =>
    setMenu({ hidden: listed ? form.menu.hidden.filter((h) => h.toLowerCase() !== title.toLowerCase()) : [...form.menu.hidden, title] });

  useEffect(() => {
    if (!editing) return;
    portalApi
      .get(`/notes/${id}`)
      .then(({ data }) => {
        const n = data.data;
        setWasPublished(!!n.isPublished);
        setForm({
          title: n.title, summary: n.summary || "", body: n.body || "", course: n.course?._id || "", topic: n.topic?._id || "",
          batchesText: (n.batches || []).join(", "), isPublished: n.isPublished, pinned: n.pinned, attachments: n.attachments || [],
          menu: { ...MENU, ...(n.menu || {}), hidden: n.menu?.hidden || [] },
        });
      })
      .catch((err) => setError(err.response?.data?.message || "Could not load this note"))
      .finally(() => setLoading(false));
  }, [id, editing]);

  const uploadFile = async (file) => {
    const fd = new FormData();
    fd.append("file", file);
    const { data } = await portalApi.post("/notes/upload", fd);
    fresh.current.push(data.data);
    return data.data;
  };

  // Inline pictures also become attachments so they are tracked (and cleaned up) with the note
  const uploadInline = async (file) => {
    const att = await uploadFile(file);
    setForm((f) => ({ ...f, attachments: [...f.attachments, att] }));
    return att;
  };

  const removeAttachment = async (att) => {
    setForm((f) => ({ ...f, attachments: f.attachments.filter((a) => a.publicId !== att.publicId) }));
    // Not saved yet: remove it from storage right away. Saved files are removed when the note is saved.
    if (fresh.current.some((a) => a.publicId === att.publicId)) {
      fresh.current = fresh.current.filter((a) => a.publicId !== att.publicId);
      portalApi.post("/notes/upload/discard", { publicId: att.publicId, resourceType: att.resourceType }).catch(() => {});
    }
  };

  const cancel = () => {
    fresh.current.forEach((a) => portalApi.post("/notes/upload/discard", { publicId: a.publicId, resourceType: a.resourceType }).catch(() => {}));
    navigate("/admin/notes");
  };

  // publish = true  -> visible to students; false -> saved as a draft (hidden)
  // publish = true  -> visible to students; false -> saved as a draft (hidden).
  // Publishing (or saving changes to a published note) asks whether to notify students.
  const save = async (publish) => {
    if (!form.title.trim()) return toast.error("Please give the note a title");

    let notify = false;
    if (publish) {
      const update = editing && wasPublished;
      const choice = await askNotify({
        title: update ? "Save your changes?" : "Publish this note?",
        body: update
          ? "Students can already see this note. Do you want to tell them it was updated? You can also save quietly."
          : "Do you want students to be notified that it is available? You can also publish quietly.",
        notifyLabel: update ? "Save and notify students" : "Publish and notify students",
        quietLabel: update ? "Save quietly" : "Publish without notifying",
      });
      if (choice === "cancel") return;
      notify = choice === "notify";
    }

    setSaving(true);
    const payload = {
      title: form.title, summary: form.summary, body: form.body, course: form.course || null, topic: form.course ? form.topic || null : null,
      batches: form.batchesText.split(",").map((b) => b.trim()).filter(Boolean),
      isPublished: publish, pinned: form.pinned, attachments: form.attachments, menu: form.menu,
    };
    try {
      const res = editing ? await portalApi.put(`/notes/${id}`, payload) : await portalApi.post("/notes", payload);
      fresh.current = [];
      if (publish && notify) {
        await api.post("/notifications", { kind: "note", refId: res.data.data._id, title: editing && wasPublished ? "Note updated" : "New note" })
          .catch(() => toast.error("Saved, but the notification could not be sent"));
      }
      toast.success(!publish ? "Saved as a draft. Students cannot see it yet" : notify ? "Saved. Students have been notified" : "Saved quietly. Students were not notified");
      navigate("/admin/notes");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not save the note");
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (error) return <ErrorState message={error}><BackLink to="/admin/notes">Back to notes</BackLink></ErrorState>;

  const inlineUrls = form.attachments.filter((a) => form.body.includes(a.url)).map((a) => a.url);

  return (
    <div className="page space-y-6">
      {notifyDialog}
      <PageHeader
        back={<BackLink to="/admin/notes">All notes</BackLink>}
        eyebrow="Notes"
        title={editing ? "Edit note" : "New note"}
        actions={
          <>
            <button onClick={cancel} className="btn-secondary" disabled={saving}>Cancel</button>
            {editing && wasPublished ? (
              <>
                <button onClick={() => save(false)} className="btn-secondary" disabled={saving}>Move to drafts</button>
                <button onClick={() => save(true)} className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
              </>
            ) : (
              <>
                <button onClick={() => save(false)} className="btn-secondary" disabled={saving}>Save as draft</button>
                <button onClick={() => save(true)} className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Publish"}</button>
              </>
            )}
          </>
        }
      />

      <div className="grid lg:grid-cols-[1fr_20rem] gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <Field label="Title">
            <input className="input !text-base !font-semibold" value={form.title} maxLength={160} onChange={(e) => set({ title: e.target.value })} placeholder="e.g. Cardiac cycle: key points" />
          </Field>
          <CourseUnitPicker
            courseId={form.course}
            topicId={form.topic}
            onChange={({ courseId, topicId }) => set({ course: courseId, topic: topicId })}
            courseHint="Students find this note inside this course. Choose General to show it under “General notes”."
            unitHint="Notes sit in units (Unit 1, Unit 2 …) in this order inside the course. Review quizzes you attach to the same unit appear at the end of the note."
          />
          <Field label="Short summary" hint="Shown on the notes list. Optional.">
            <textarea className="input" rows={2} maxLength={400} value={form.summary} onChange={(e) => set({ summary: e.target.value })} />
          </Field>

          <div>
            <span className="field-label">Note</span>
            <MarkdownEditor value={form.body} onChange={(body) => set({ body })} onUploadImage={uploadInline} />
          </div>

          <div>
            <span className="field-label">Files (PDF, PowerPoint, Word, pictures)</span>
            <AttachmentManager
              attachments={form.attachments}
              inlineUrls={inlineUrls}
              onUpload={uploadFile}
              onAdd={(att) => setForm((f) => ({ ...f, attachments: [...f.attachments, att] }))}
              onRemove={removeAttachment}
            />
          </div>
        </div>

        <aside className="card p-5 space-y-5 lg:sticky lg:top-20">
          <div>
            <p className="text-sm font-semibold text-ink">Status</p>
            <p className="mt-1.5">
              <span className={editing && wasPublished ? "chip-good" : "chip-warm"}>{editing && wasPublished ? "Published" : "Draft"}</span>
            </p>
            <p className="mt-2 text-xs text-faint">
              {editing && wasPublished
                ? "Students can see this note. Use “Move to drafts” to hide it again."
                : "Hidden from students until you press Publish."}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">Pin to top</p>
              <p className="text-xs text-faint">Shown first in the list</p>
            </div>
            <Toggle checked={form.pinned} onChange={(v) => set({ pinned: v })} label="Pinned" />
          </div>
          {detected.ok && (
            <div>
              <p className="text-sm font-semibold text-ink">Left menu for students</p>
              <p className="mt-0.5 text-xs leading-relaxed text-faint">Tick what is listed on the left. Unticked sections open inside the section before them, so nothing is lost.</p>
              <div className="mt-2 -mx-2">
                {detected.pinned.some((p) => p.title) && <MenuCheck label="Introduction" note="opens first" checked={form.menu.showIntro} onChange={(v) => setMenu({ showIntro: v })} />}
                {detected.sections.map((sec) => (
                  <MenuCheck key={sec.id} label={sec.title} checked={!isHidden(sec.title)} onChange={(v) => toggleSection(sec.title, v)} />
                ))}
                <MenuCheck label="Slides & files" checked={form.menu.showFiles} onChange={(v) => setMenu({ showFiles: v })} />
                <MenuCheck label="Review quiz" checked={form.menu.showQuiz} onChange={(v) => setMenu({ showQuiz: v })} note={form.topic ? "" : "needs a unit"} />
              </div>
            </div>
          )}
          <Field label="Batches (optional)" hint="Comma separated. Leave empty to share with every student.">
            <input className="input" value={form.batchesText} onChange={(e) => set({ batchesText: e.target.value })} placeholder="e.g. 2026-A, 2026-B" />
          </Field>
        </aside>
      </div>
    </div>
  );
}