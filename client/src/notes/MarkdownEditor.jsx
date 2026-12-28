import { useRef, useState } from "react";
import Icon from "../learn/components/Icon";
import { Segmented } from "../learn/components/ui";
import { useToast } from "../learn/components/Feedback";
import Markdown from "./Markdown";
import { hasRichStructure, htmlToMarkdown } from "./htmlToMarkdown";

/**
 * Markdown editor with a formatting toolbar, live preview and image upload.
 *
 * Paste straight from Word, Google Docs, ChatGPT or a web page: bold text,
 * headings, lists, tables and links keep their structure automatically
 * (use Ctrl/Cmd + Shift + V to paste as plain text instead).
 *
 *   onUploadImage(file) -> Promise<attachment>   (called for each image)
 */
export default function MarkdownEditor({ value, onChange, onUploadImage }) {
  const ref = useRef(null);
  const fileRef = useRef(null);
  const toast = useToast();
  const [tab, setTab] = useState("write");
  const [busy, setBusy] = useState(false);

  const put = (next, selStart, selEnd) => {
    onChange(next);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  };

  // **bold**, *italic*, [link](...)
  const wrap = (before, after = before, placeholder = "text") => {
    const el = ref.current;
    const s = el.selectionStart;
    const e = el.selectionEnd;
    const sel = value.slice(s, e) || placeholder;
    put(value.slice(0, s) + before + sel + after + value.slice(e), s + before.length, s + before.length + sel.length);
  };

  // "## ", "- ", "1. ", "> " at the start of the current line
  const prefixLine = (prefix) => {
    const el = ref.current;
    const s = el.selectionStart;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    put(value.slice(0, lineStart) + prefix + value.slice(lineStart), s + prefix.length, s + prefix.length);
  };

  const insertText = (text) => {
    const el = ref.current;
    const s = el ? el.selectionStart : value.length;
    const e = el ? el.selectionEnd : value.length;
    put(value.slice(0, s) + text + value.slice(e), s + text.length, s + text.length);
  };

  const insertImage = async (file) => {
    if (!file || !onUploadImage) return;
    setBusy(true);
    try {
      const att = await onUploadImage(file);
      const el = ref.current;
      const pos = el ? el.selectionStart : value.length;
      const md = `\n![${att.name.replace(/[[\]]/g, "")}](${att.url})\n`;
      put(value.slice(0, pos) + md + value.slice(pos), pos + md.length, pos + md.length);
    } catch (err) {
      toast.error(err.response?.data?.message || "Image upload failed");
    } finally {
      setBusy(false);
    }
  };

  const onPaste = (e) => {
    // 1. A copied picture: upload it
    const img = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith("image/"));
    if (img) { e.preventDefault(); insertImage(img); return; }

    // 2. Rich text (Word / Docs / AI chat): keep bold, headings, lists, tables
    const html = e.clipboardData?.getData("text/html");
    if (html && hasRichStructure(html)) {
      try {
        const md = htmlToMarkdown(html);
        if (md.trim()) {
          e.preventDefault();
          insertText(md);
          toast.success("Pasted with formatting kept");
        }
      } catch {
        /* fall back to the browser's normal plain-text paste */
      }
    }
  };

  const TOOLS = [
    { icon: "heading", title: "Heading", run: () => prefixLine("## ") },
    { icon: "bold", title: "Bold", run: () => wrap("**") },
    { icon: "italic", title: "Italic", run: () => wrap("*") },
    { icon: "list", title: "Bulleted list", run: () => prefixLine("- ") },
    { icon: "quote", title: "Quote", run: () => prefixLine("> ") },
    { icon: "link", title: "Link", run: () => wrap("[", "](https://)", "link text") },
  ];

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-surface px-3 py-2">
        <Segmented value={tab} onChange={setTab} options={[{ value: "write", label: "Write" }, { value: "preview", label: "Preview" }]} />
        {tab === "write" && (
          <div className="flex items-center gap-0.5 ml-auto">
            {TOOLS.map((t) => (
              <button key={t.title} type="button" title={t.title} aria-label={t.title} onClick={t.run}
                className="grid place-items-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-sunk transition">
                <Icon name={t.icon} size={17} />
              </button>
            ))}
            <button type="button" title="Insert image" aria-label="Insert image" disabled={busy} onClick={() => fileRef.current?.click()}
              className="grid place-items-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-sunk transition disabled:opacity-50">
              {busy ? <span className="w-4 h-4 rounded-full border-2 border-line border-t-brand animate-spin" /> : <Icon name="image" size={17} />}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden"
              onChange={(e) => { insertImage(e.target.files?.[0]); e.target.value = ""; }} />
          </div>
        )}
      </div>

      {tab === "write" ? (
        <>
          <textarea
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onPaste={onPaste}
            rows={16}
            placeholder={"Write your note here, or paste it from Word, Google Docs or an AI chat.\n\nBold text, headings, lists and tables keep their formatting when pasted."}
            className="block w-full resize-y bg-raised px-4 py-3.5 text-[15px] leading-relaxed text-ink placeholder:text-faint focus:outline-none min-h-[22rem]"
            style={{ fontFamily: "var(--font-mono)" }}
          />
          <p className="border-t border-line bg-surface px-4 py-2 text-xs text-faint">
            Tip: paste straight from Word, Google Docs or an AI chat and the formatting is kept. Use Preview to see exactly what students will read.
          </p>
        </>
      ) : (
        <div className="min-h-[22rem] px-5 py-4 bg-raised">
          {value.trim() ? <Markdown source={value} /> : <p className="text-sm text-faint">Nothing to preview yet.</p>}
        </div>
      )}
    </div>
  );
}