import { useEffect, useState } from "react";
import Icon from "../learn/components/Icon";
import { KIND_META, downloadUrl, fileSize, previewUrl } from "./files";

/**
 * Student: shows a note's attachments.
 *  - pictures open in a lightbox
 *  - PDF / PowerPoint / Word can be previewed inline, opened or downloaded
 * Pictures that are already shown inside the note body are skipped.
 */
export default function AttachmentViewer({ attachments = [], body = "" }) {
  const [open, setOpen] = useState(null);       // id of the file being previewed
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    if (!lightbox) return undefined;
    const esc = (e) => { if (e.key === "Escape") setLightbox(null); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [lightbox]);

  const shown = attachments.filter((a) => !(a.kind === "image" && body.includes(a.url)));
  const images = shown.filter((a) => a.kind === "image");
  const files = shown.filter((a) => a.kind !== "image");
  if (!shown.length) return null;

  return (
    <section className="space-y-4" aria-label="Attachments">
      <h2 className="font-display text-base font-bold text-ink">Attachments</h2>

      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {images.map((a) => (
            <button key={a._id} type="button" onClick={() => setLightbox(a)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-sunk">
              <img src={a.url} alt={a.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            </button>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <ul className="space-y-3">
          {files.map((a) => {
            const meta = KIND_META[a.kind] || KIND_META.doc;
            const isOpen = open === a._id;
            return (
              <li key={a._id} className="card overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <span className={`grid place-items-center w-11 h-11 rounded-xl shrink-0 ${meta.tone}`}><Icon name={meta.icon} size={22} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink truncate">{a.name}</p>
                    <p className="text-xs text-faint">{[meta.label, fileSize(a.size)].filter(Boolean).join(" · ")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setOpen(isOpen ? null : a._id)} className="btn-secondary btn-sm">
                      <Icon name="eye" size={15} /> {isOpen ? "Hide" : "Preview"}
                    </button>
                    <a href={a.url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm hidden sm:inline-flex">
                      <Icon name="external" size={15} /> Open
                    </a>
                    <a href={downloadUrl(a)} className="btn-primary btn-sm" download>
                      <Icon name="download" size={15} /> Download
                    </a>
                  </div>
                </div>
                {isOpen && (
                  <div className="border-t border-line bg-sunk animate-enter">
                    <iframe title={a.name} src={previewUrl(a)} loading="lazy" className="block w-full h-[70vh] bg-raised" />
                    {a.kind !== "pdf" && (
                      <p className="px-4 py-2 text-xs text-faint">Preview provided by the Microsoft Office viewer. Download the file for the best experience.</p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {lightbox && (
        <div role="dialog" aria-modal="true" aria-label={lightbox.name} onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4 animate-fade-in cursor-zoom-out">
          <img src={lightbox.url} alt={lightbox.name} className="max-h-[90vh] max-w-full rounded-2xl shadow-pop" />
          <button type="button" aria-label="Close" className="absolute top-4 right-4 grid place-items-center w-10 h-10 rounded-full bg-white/15 text-white hover:bg-white/25 transition">
            <Icon name="x" size={20} />
          </button>
        </div>
      )}
    </section>
  );
}
