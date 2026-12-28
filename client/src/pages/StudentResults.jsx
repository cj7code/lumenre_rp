/**
 * ==========================================================
 * pages/StudentResults.jsx
 * ----------------------------------------------------------
 * Student results, in one place:
 *
 *  - Every result slip is listed once, grouped by academic year
 *  - ONE action ("View") opens the slip inside the page
 *  - The in-page viewer has zoom, page navigation, print,
 *    open-in-new-tab, fullscreen and download
 *  - Slips the administrator has not released yet are shown as
 *    "Awaiting release" and can't be opened
 *
 * The open slip is kept in the address (?slip=ID) so refresh,
 * back-button and sharing the page all behave naturally.
 * ==========================================================
 */

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { Document, Page, pdfjs } from "react-pdf";

import API from "../api/axios";
import { StudentAuthContext } from "../context/StudentAuthContext";
import { getResultDownloadName, getCloudinaryDownloadUrl } from "../utils/resultDownload";

import Icon from "../learn/components/Icon";
import { EmptyState, ErrorState, PageHeader } from "../learn/components/ui";

pdfjs.GlobalWorkerOptions.workerSrc =
  new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

/* ------------------------------------------------------------------ helpers */

const ZOOM_MIN = 0.6;
const ZOOM_MAX = 2.4;
const ZOOM_STEP = 0.2;

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";

const termLabel = (r) => `Year ${r.year} · Semester ${r.semester}`;

// Small inline glyphs for actions that the shared icon set doesn't include
const Glyph = ({ d, size = 17 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const G = {
  print: "M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 14h10v6H7v-6Z",
  expand: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  shrink: "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
};

const ToolButton = ({ onClick, label, children, disabled, className = "" }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className={`grid h-9 min-w-9 place-items-center rounded-lg px-2 text-muted transition hover:bg-sunk hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent ${className}`}
  >
    {children}
  </button>
);

/* ---------------------------------------------------------------- list card */

function ResultCard({ item, active, onOpen, downloadHref }) {
  const released = item.released;
  return (
    <article
      className={`card flex flex-col p-5 transition-all duration-300 ${released ? "card-hover" : ""} ${active ? "border-brand ring-4 ring-brand/15" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${released ? "bg-good-soft text-good" : "bg-sunk text-faint"}`}>
          <Icon name={released ? "medal" : "lock"} size={22} />
        </span>
        <span className={released ? "chip-good" : "chip-warm"}>{released ? "Released" : "Awaiting release"}</span>
      </div>

      <h3 className="mt-4 font-display text-lg font-bold leading-snug text-ink">{termLabel(item)}</h3>
      <p className="mt-0.5 text-sm text-muted">Academic year {item.academicYear}</p>
      {item.createdAt && <p className="mt-1 text-xs text-faint">Uploaded {fmtDate(item.createdAt)}</p>}

      {released ? (
        <div className="mt-5 flex items-center gap-2">
          <button onClick={() => onOpen(item._id)} className="btn-primary flex-1">
            <Icon name="eye" size={16} /> {active ? "Viewing" : "View"}
          </button>
          <a href={downloadHref} target="_blank" rel="noopener noreferrer" title="Download PDF" aria-label={`Download ${termLabel(item)}`} className="btn-secondary !px-3">
            <Icon name="download" size={16} />
          </a>
        </div>
      ) : (
        <p className="mt-5 rounded-xl bg-warm-soft px-3.5 py-2.5 text-sm text-ink/90">
          This result has not been released yet. It will appear here as soon as the administration publishes it.
        </p>
      )}
    </article>
  );
}

/* ------------------------------------------------------------------ viewer */

function SlipViewer({ item, student, onClose }) {
  const shellRef = useRef(null);
  const scrollRef = useRef(null);
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [failed, setFailed] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const filename = useMemo(
    () => getResultDownloadName({ studentName: student?.fullName, academicYear: item.academicYear, year: item.year, semester: item.semester }),
    [student, item]
  );
  const downloadHref = getCloudinaryDownloadUrl(item.downloadUrl, filename);

  // New slip -> reset the viewer
  useEffect(() => {
    setNumPages(0); setPage(1); setZoom(1); setFailed(false);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [item._id]);

  // Track the width of the reading area so pages always fit it
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    const update = () => setWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === shellRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const pageWidth = Math.max(240, Math.min(width - 32, 960)) * zoom;

  // Which page is in view while scrolling
  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const marks = el.querySelectorAll("[data-page]");
    const line = el.scrollTop + el.clientHeight * 0.35;
    let current = 1;
    marks.forEach((m) => { if (m.offsetTop <= line) current = Number(m.dataset.page); });
    setPage(current);
  }, []);

  const goTo = (n) => {
    const el = scrollRef.current;
    const target = el?.querySelector(`[data-page="${n}"]`);
    if (el && target) el.scrollTo({ top: target.offsetTop - 12, behavior: "smooth" });
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else shellRef.current?.requestFullscreen?.();
  };

  // Print without downloading: the pages are already drawn on canvases in the viewer,
  // so they are copied into a hidden frame and sent to the printer.
  const printSlip = async () => {
    const canvases = Array.from(scrollRef.current?.querySelectorAll("canvas") || []);
    if (!canvases.length) { window.open(item.downloadUrl, "_blank", "noopener,noreferrer"); return; }

    const title = filename.replace(/\.pdf$/i, "");
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(frame);

    const doc = frame.contentDocument;
    doc.open();
    doc.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>` +
      `<style>@page{size:auto;margin:8mm}html,body{margin:0;background:#fff}` +
      `img{display:block;width:100%;height:auto;break-after:page;page-break-after:always}` +
      `img:last-child{break-after:auto;page-break-after:auto}</style></head><body>` +
      canvases.map((c) => `<img src="${c.toDataURL("image/jpeg", 0.95)}" alt="">`).join("") +
      `</body></html>`
    );
    doc.close();

    await Promise.all(Array.from(doc.images).map((img) => (img.decode ? img.decode().catch(() => {}) : Promise.resolve())));
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => frame.remove(), 60000);
  };

  const pct = Math.round(zoom * 100);

  return (
    <section
      ref={shellRef}
      aria-label={`Result slip: ${termLabel(item)}`}
      className={`card flex flex-col overflow-hidden ${fullscreen ? "h-screen rounded-none" : "h-[80vh] min-h-[30rem]"}`}
    >
      {/* Title row */}
      <div className="flex items-center gap-3 border-b border-line bg-surface px-3 py-3 sm:px-4">
        <button onClick={onClose} className="btn-secondary btn-sm shrink-0">
          <Icon name="arrowL" size={15} /> <span className="hidden sm:inline">All results</span><span className="sm:hidden">Back</span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold text-ink sm:text-base">{termLabel(item)}</p>
          <p className="truncate text-xs text-faint">{item.academicYear} · {student?.fullName}</p>
        </div>
        <a href={downloadHref} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm shrink-0">
          <Icon name="download" size={15} /> <span className="hidden sm:inline">Download PDF</span><span className="sm:hidden">Save</span>
        </a>
      </div>

      {/* Tools row */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-raised px-2 py-1.5 sm:px-3">
        <div className="flex items-center">
          <ToolButton label="Zoom out" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2)))} disabled={zoom <= ZOOM_MIN}><Glyph d={G.minus} /></ToolButton>
          <button type="button" onClick={() => setZoom(1)} title="Fit to width" className="h-9 min-w-[3.5rem] rounded-lg px-2 text-xs font-bold text-ink transition hover:bg-sunk">{pct}%</button>
          <ToolButton label="Zoom in" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2)))} disabled={zoom >= ZOOM_MAX}><Glyph d={G.plus} /></ToolButton>
        </div>

        {numPages > 0 && (
          <div className="flex items-center">
            <ToolButton label="Previous page" onClick={() => goTo(Math.max(1, page - 1))} disabled={page <= 1}><Icon name="arrowL" size={16} /></ToolButton>
            <span className="min-w-[4.5rem] text-center text-xs font-semibold text-muted">Page {page} / {numPages}</span>
            <ToolButton label="Next page" onClick={() => goTo(Math.min(numPages, page + 1))} disabled={page >= numPages}><Icon name="arrowR" size={16} /></ToolButton>
          </div>
        )}

        <div className="ml-auto flex items-center">
          <ToolButton label="Print" onClick={printSlip}><Glyph d={G.print} /></ToolButton>
          <ToolButton label="Open in a new tab" onClick={() => window.open(item.downloadUrl, "_blank", "noopener,noreferrer")}><Icon name="external" size={17} /></ToolButton>
          <ToolButton label={fullscreen ? "Exit full screen" : "Full screen"} onClick={toggleFullscreen}><Glyph d={fullscreen ? G.shrink : G.expand} /></ToolButton>
        </div>
      </div>

      {/* Reading area */}
      <div ref={scrollRef} onScroll={onScroll} className="relative min-h-0 flex-1 overflow-auto bg-sunk px-3 py-4 sm:px-4">
        {failed ? (
          <div className="mx-auto mt-10 max-w-sm text-center">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-bad-soft text-bad"><Icon name="file" size={24} /></span>
            <p className="font-display font-bold text-ink">We couldn&rsquo;t display this slip here</p>
            <p className="mt-1 text-sm text-muted">You can still download it or open it in a new tab.</p>
            <div className="mt-4 flex justify-center gap-2">
              <a href={downloadHref} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm"><Icon name="download" size={15} /> Download</a>
              <a href={item.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">Open</a>
            </div>
          </div>
        ) : (
          <Document
            key={item._id}
            file={item.downloadUrl}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            onLoadError={() => setFailed(true)}
            loading={<div className="mx-auto mt-10 flex flex-col items-center gap-3 text-sm text-muted"><span className="h-8 w-8 animate-spin rounded-full border-[3px] border-line border-t-brand" />Loading your result slip…</div>}
            error={null}
          >
            {width > 0 && Array.from({ length: numPages }, (_, i) => (
              <div key={i} data-page={i + 1} className="mx-auto mb-4 w-fit bg-white shadow-lift">
                <Page pageNumber={i + 1} width={pageWidth} renderTextLayer={false} renderAnnotationLayer={false} />
              </div>
            ))}
          </Document>
        )}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------- page */

export default function StudentResults() {
  const { student, studentToken } = useContext(StudentAuthContext);
  const [params, setParams] = useSearchParams();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [year, setYear] = useState("all");

  useEffect(() => {
    if (!studentToken) return;
    API.get("/result-slips/my-results", { headers: { Authorization: `Bearer ${studentToken}` } })
      .then((res) => setResults(res.data.data || []))
      .catch((err) => setError(err.response?.data?.message || "Unable to load results."))
      .finally(() => setLoading(false));
  }, [studentToken]);

  const selectedId = params.get("slip");
  const selected = results.find((r) => r._id === selectedId && r.released) || null;

  const open = (id) => setParams({ slip: id });
  const close = () => setParams({});

  const hrefFor = useCallback(
    (r) =>
      getCloudinaryDownloadUrl(
        r.downloadUrl,
        getResultDownloadName({ studentName: student?.fullName, academicYear: r.academicYear, year: r.year, semester: r.semester })
      ),
    [student]
  );

  const years = useMemo(() => [...new Set(results.map((r) => r.academicYear))].sort().reverse(), [results]);

  const groups = useMemo(() => {
    const list = results.filter((r) => year === "all" || r.academicYear === year);
    return years
      .filter((y) => list.some((r) => r.academicYear === y))
      .map((y) => ({
        year: y,
        items: list.filter((r) => r.academicYear === y).sort((a, b) => a.year - b.year || a.semester - b.semester),
      }));
  }, [results, years, year]);

  const releasedCount = results.filter((r) => r.released).length;

  if (!studentToken) return <Navigate to="/student/login" replace />;

  return (
    <div className="page space-y-6">
      <PageHeader
        eyebrow="Results"
        title="My results"
        subtitle={`${student?.fullName || ""} · Student ID ${student?.studentId || ""}`}
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-48" />)}</div>
      ) : error ? (
        <ErrorState message={error} />
      ) : results.length === 0 ? (
        <EmptyState icon="medal" title="No result slips yet" body="When the administration uploads your results they will appear here." />
      ) : selected ? (
        /* ---------- viewer layout: slim list on the left, slip on the right ---------- */
        <div className="grid items-start gap-5 lg:grid-cols-[17rem_1fr]">
          <aside className="hidden lg:block lg:sticky lg:top-20">
            <p className="eyebrow mb-2">Your results</p>
            <nav className="card divide-y divide-line overflow-hidden" aria-label="Result slips">
              {results.slice().sort((a, b) => b.academicYear.localeCompare(a.academicYear) || a.year - b.year || a.semester - b.semester).map((r) => {
                const on = r._id === selected._id;
                return (
                  <button
                    key={r._id}
                    disabled={!r.released}
                    onClick={() => open(r._id)}
                    aria-current={on ? "true" : undefined}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${on ? "bg-brand-soft" : "hover:bg-sunk/60"} disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    <Icon name={r.released ? "medal" : "lock"} size={17} className={on ? "text-brand-strong" : "text-faint"} />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate text-sm font-semibold ${on ? "text-brand-strong" : "text-ink"}`}>{termLabel(r)}</span>
                      <span className="block truncate text-xs text-faint">{r.released ? r.academicYear : "Awaiting release"}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <SlipViewer item={selected} student={student} onClose={close} />
        </div>
      ) : (
        /* ---------- list layout ---------- */
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-2">
              <span className="chip-good"><Icon name="check" size={13} strokeWidth={3} /> {releasedCount} released</span>
              {results.length - releasedCount > 0 && <span className="chip-warm">{results.length - releasedCount} awaiting release</span>}
            </div>
            {years.length > 1 && (
              <label className="ml-auto flex items-center gap-2 text-sm font-semibold text-muted">
                Academic year
                <select value={year} onChange={(e) => setYear(e.target.value)} className="input !w-auto !py-2">
                  <option value="all">All years</option>
                  {years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
            )}
          </div>

          {groups.map((g) => (
            <section key={g.year} aria-label={`Academic year ${g.year}`} className="space-y-3">
              <h2 className="font-display text-base font-bold text-ink">Academic year {g.year}</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
                {g.items.map((r) => (
                  <ResultCard key={r._id} item={r} active={false} onOpen={open} downloadHref={hrefFor(r)} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  );
}