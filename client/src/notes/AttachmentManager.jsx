import { useRef, useState } from "react";
import Icon from "../learn/components/Icon";
import { useToast } from "../learn/components/Feedback";
import { ACCEPT, KIND_META, fileSize } from "./files";

/**
 * Admin: upload pictures, PDFs and PowerPoint/Word files and list them.
 *   onUpload(file) -> Promise<attachment>
 *   onRemove(attachment)   (parent decides what removal means)
 */
export default function AttachmentManager({ attachments, onAdd, onRemove, onUpload, inlineUrls = [] }) {
  const toast = useToast();
  const inputRef = useRef(null);
  const [pending, setPending] = useState([]); // names currently uploading
  const [drag, setDrag] = useState(false);

  const handleFiles = async (files) => {
    for (const file of files) {
      setPending((p) => [...p, file.name]);
      try {
        const att = await onUpload(file);
        onAdd(att);
      } catch (err) {
        toast.error(`${file.name}: ${err.response?.data?.message || err.message || "upload failed"}`);
      } finally {
        setPending((p) => p.filter((n, i) => i !== p.indexOf(file.name)));
      }
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handleFiles([...e.dataTransfer.files]); }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click(); }}
        className={`cursor-pointer rounded-2xl border-2 border-dashed px-5 py-7 text-center transition ${drag ? "border-brand bg-brand-soft" : "border-line hover:border-faint/60 bg-surface"}`}
      >
        <span className="mx-auto mb-2 grid place-items-center w-11 h-11 rounded-xl bg-brand-soft text-brand-strong"><Icon name="upload" size={22} /></span>
        <p className="text-sm font-semibold text-ink">Drop files here or click to upload</p>
        <p className="text-xs text-faint mt-1">Pictures, PDF, PowerPoint or Word · up to 10 MB each</p>
        <input ref={inputRef} type="file" multiple accept={ACCEPT} className="hidden"
          onChange={(e) => { handleFiles([...e.target.files]); e.target.value = ""; }} />
      </div>

      {(attachments.length > 0 || pending.length > 0) && (
        <ul className="card divide-y divide-line">
          {attachments.map((a) => {
            const meta = KIND_META[a.kind] || KIND_META.doc;
            const inline = inlineUrls.includes(a.url);
            return (
              <li key={a.publicId} className="flex items-center gap-3 px-4 py-3">
                {a.kind === "image"
                  ? <img src={a.url} alt="" className="w-10 h-10 rounded-lg object-cover border border-line shrink-0" />
                  : <span className={`grid place-items-center w-10 h-10 rounded-lg shrink-0 ${meta.tone}`}><Icon name={meta.icon} size={20} /></span>}
                <div className="min-w-0 flex-1">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold text-ink truncate hover:underline">{a.name}</a>
                  <p className="text-xs text-faint">{[meta.label, fileSize(a.size), inline ? "shown inside the note" : null].filter(Boolean).join(" · ")}</p>
                </div>
                <button type="button" onClick={() => onRemove(a)} aria-label={`Remove ${a.name}`}
                  className="grid place-items-center w-8 h-8 rounded-lg text-faint hover:text-bad hover:bg-bad-soft transition">
                  <Icon name="trash" size={17} />
                </button>
              </li>
            );
          })}
          {pending.map((n, i) => (
            <li key={`p${i}`} className="flex items-center gap-3 px-4 py-3 text-sm text-muted">
              <span className="w-5 h-5 rounded-full border-2 border-line border-t-brand animate-spin shrink-0" />
              <span className="truncate">Uploading {n}…</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
