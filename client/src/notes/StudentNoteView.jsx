/**
 * ==========================================================
 * notes/StudentNoteView.jsx
 * ----------------------------------------------------------
 * The student reader.
 *
 *   Left   only the titles the admin chose (kept minimal)
 *   Right  the content; ONLY this side scrolls, so the navbar
 *          and the menu stay where they are
 *
 * Introduction / Objectives have their own entry at the top of the
 * menu and appear only there. Slides & files and the review quiz
 * come last.
 *
 * The admin decides what is listed on the left (note editor,
 * "Left menu"). A section that is not listed opens inside the
 * section before it, so no content is lost. If the Introduction
 * entry is switched off, its text opens at the start of the first
 * topic instead.
 * ==========================================================
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { portalApi } from "../learn/api";
import Icon from "../learn/components/Icon";
import { BackLink, ErrorState, PageSkeleton } from "../learn/components/ui";
import Markdown from "./Markdown";
import AttachmentViewer from "./AttachmentViewer";
import { splitNote } from "./sections";

/* -------------------------------------------------------------- review quiz */

function ReviewQuizPanel({ quizzes }) {
  return (
    <section className="space-y-4">
      <div>
        <p className="eyebrow mb-1">Review</p>
        <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">Test what you have learned</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">You have worked through the notes. Try the review quiz to check what stuck. You can retake it as often as you like.</p>
      </div>
      <ul className="space-y-3">
        {quizzes.map((q) => (
          <li key={q._id} className="card flex flex-wrap items-center gap-4 p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Icon name="quiz" size={22} /></span>
            <div className="min-w-0 flex-1 basis-48">
              <p className="font-display font-bold leading-snug text-ink">{q.title}</p>
              <p className="mt-0.5 text-xs text-faint">
                {[q.external ? "Online form" : `${q.questionCount} question${q.questionCount === 1 ? "" : "s"}`, q.timeLimitMinutes ? `${q.timeLimitMinutes} min` : null, q.passPercentage ? `pass mark ${q.passPercentage}%` : null].filter(Boolean).join(" · ")}
              </p>
            </div>
            {q.best != null && <span className={q.best >= (q.passPercentage || 50) ? "chip-good" : "chip-warm"}>Best {q.best}%</span>}
            {q.external
              ? <a href={q.googleFormUrl} target="_blank" rel="noopener noreferrer" className="btn-primary btn-sm">Open quiz <Icon name="external" size={14} /></a>
              : <Link to={`/learn/quiz/${q._id}`} className="btn-primary btn-sm">{q.best != null ? "Try again" : "Start review quiz"} <Icon name="arrowR" size={14} /></Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ----------------------------------------------------------------- the page */

export default function StudentNoteView() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const [note, setNote] = useState(null);
  const [error, setError] = useState("");
  const paneRef = useRef(null);
  const navRef = useRef(null);
  const moved = useRef(false);

  useEffect(() => {
    setNote(null);
    portalApi
      .get(`/notes/${id}`)
      .then(({ data }) => setNote(data.data))
      .catch((err) => setError(err.response?.status === 404 ? "This note isn't available." : err.response?.data?.message || "Could not load this note"));
  }, [id]);

  const body = note?.body || "";
  const menu = note?.menu || {};
  const split = useMemo(() => splitNote(body), [body]);
  const files = useMemo(() => (note?.attachments || []).filter((a) => !(a.kind === "image" && body.includes(a.url))), [note, body]);
  const quizzes = note?.reviewQuizzes || [];

  // Sections the admin chose to list; the others open inside the section before them
  const topics = useMemo(() => {
    const hidden = new Set((menu.hidden || []).map((t) => t.toLowerCase()));
    const list = [];
    let lead = [];
    split.sections.forEach((s) => {
      if (hidden.has(s.title.toLowerCase())) {
        if (list.length) list[list.length - 1].after.push(s); else lead.push(s);
      } else {
        list.push({ ...s, before: lead, after: [] });
        lead = [];
      }
    });
    return list;
  }, [split, menu.hidden]);

  const useSplit = split.ok && topics.length >= 1 && (topics.length >= 2 || split.pinned.length > 0);

  const showIntroItem = menu.showIntro !== false && split.pinned.length > 0;
  const showFilesItem = menu.showFiles !== false && files.length > 0;
  const showQuizItem = menu.showQuiz !== false && quizzes.length > 0;

  const items = useMemo(() => {
    const list = [];
    if (showIntroItem) list.push({ key: "intro", label: "Introduction" });
    topics.forEach((t) => list.push({ key: t.id, label: t.title }));
    if (showFilesItem) list.push({ key: "files", label: "Slides & files", end: true });
    if (showQuizItem) list.push({ key: "quiz", label: "Review quiz", end: true });
    return list;
  }, [topics, showIntroItem, showFilesItem, showQuizItem]);

  const wanted = params.get("s");
  const current = items.find((i) => i.key === wanted)?.key || items[0]?.key;
  const index = items.findIndex((i) => i.key === current);
  const select = (key) => { moved.current = true; setParams({ s: key }, { replace: true }); };

  useEffect(() => {
    if (moved.current) paneRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    navRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [current]);

  const back = note?.course ? `/learn/courses/${note.course._id}?tab=notes` : "/learn";
  const backLabel = note?.course ? note.course.name : "Courses";

  if (error) return <ErrorState message={error}><BackLink to="/learn">Back to courses</BackLink></ErrorState>;
  if (!note) return <PageSkeleton />;

  const meta = [note.course?.name, note.topic?.name].filter(Boolean).join(" · ");

  /* ---- plain notes (nothing to split): ordinary single column ---- */
  if (!useSplit) {
    return (
      <article className="page-narrow space-y-8">
        <header>
          <BackLink to={back}>{backLabel}</BackLink>
          {meta && <p className="eyebrow mb-1.5">{meta}</p>}
          <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-ink sm:text-4xl">{note.title}</h1>
          {note.summary && <p className="mt-3 text-lg leading-relaxed text-muted">{note.summary}</p>}
        </header>
        {body.trim() && <Markdown source={body} />}
        <AttachmentViewer attachments={note.attachments} body={body} />
        {quizzes.length > 0 && <ReviewQuizPanel quizzes={quizzes} />}
      </article>
    );
  }

  const topic = topics.find((t) => t.id === current);
  const foldIntro = !showIntroItem && split.pinned.length > 0 && !!topic && topics[0].id === topic.id;
  const showPinned = current === "intro" || foldIntro;
  const isLastTopic = topic && topics[topics.length - 1].id === topic.id;
  // Files / quiz that are not listed on the left still appear at the end of the last topic
  const tailFiles = isLastTopic && !showFilesItem && files.length > 0;
  const tailQuiz = isLastTopic && !showQuizItem && quizzes.length > 0;
  const prev = items[index - 1];
  const next = items[index + 1];

  return (
    /* The whole reader fits the screen under the navbar: only the right side scrolls */
    <article className="mx-auto flex h-[calc(100dvh-4rem-6rem)] w-full max-w-7xl flex-col px-4 pt-3 sm:px-6 md:h-[calc(100dvh-4rem-2.5rem)] lg:px-8">
      <header className="shrink-0 pb-3">
        <BackLink to={back}>{backLabel}</BackLink>
        {meta && <p className="eyebrow -mt-1 mb-0.5">{meta}</p>}
        <h1 className="line-clamp-2 font-display text-xl font-bold leading-tight tracking-tight text-ink sm:text-2xl">{note.title}</h1>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-8">
        {/* Left: only the titles the admin chose */}
        <nav ref={navRef} aria-label="Note contents" className="min-w-0 shrink-0 lg:overflow-y-auto lg:border-r lg:border-line lg:pr-3">
          <ul className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:block lg:space-y-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
            {items.map((it) => {
              const on = it.key === current;
              return (
                <li key={it.key} className={`shrink-0 lg:shrink ${it.end && items.findIndex((x) => x.end) === items.indexOf(it) ? "lg:mt-3 lg:border-t lg:border-line lg:pt-3" : ""}`}>
                  <button
                    type="button"
                    onClick={() => select(it.key)}
                    aria-current={on ? "true" : undefined}
                    className={`w-full whitespace-nowrap rounded-full border px-3.5 py-1.5 text-left text-sm transition-colors lg:whitespace-normal lg:rounded-none lg:rounded-r-lg lg:border-0 lg:border-l-2 lg:px-3 lg:py-2 ${on ? "border-brand bg-brand-soft font-semibold text-brand-strong lg:border-brand" : "border-line text-muted hover:text-ink lg:border-transparent lg:hover:border-line"}`}
                  >
                    {it.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Right: this is the only part that scrolls */}
        <div ref={paneRef} key={current} className="min-h-0 min-w-0 flex-1 animate-enter space-y-7 overflow-y-auto overscroll-contain pb-8 lg:pr-3">
          {showPinned && split.pinned.length > 0 && (
            <div className="space-y-6">
              {split.pinned.map((p) => (
                <div key={p.id}>
                  {p.title && <h2 className="mb-3 font-display text-xl font-bold text-ink sm:text-2xl">{p.title}</h2>}
                  <Markdown source={p.source} />
                </div>
              ))}
            </div>
          )}

          {topic && (
            <section className="space-y-6">
              {topic.before.map((s) => (
                <div key={s.id}><h3 className="mb-2 font-display text-lg font-bold text-ink">{s.title}</h3><Markdown source={s.source} /></div>
              ))}
              <div>
                <h2 className="mb-4 font-display text-xl font-bold text-ink sm:text-2xl">{topic.title}</h2>
                {topic.source.trim() ? <Markdown source={topic.source} /> : <p className="text-sm text-muted">Nothing has been written for this topic yet.</p>}
              </div>
              {topic.after.map((s) => (
                <div key={s.id}><h3 className="mb-2 font-display text-lg font-bold text-ink">{s.title}</h3><Markdown source={s.source} /></div>
              ))}
            </section>
          )}

          {current === "files" && <AttachmentViewer attachments={files} body="" />}
          {current === "quiz" && <ReviewQuizPanel quizzes={quizzes} />}
          {tailFiles && <AttachmentViewer attachments={files} body="" />}
          {tailQuiz && <ReviewQuizPanel quizzes={quizzes} />}

          <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
            {prev ? <button type="button" onClick={() => select(prev.key)} className="btn-secondary btn-sm max-w-[48%]"><Icon name="arrowL" size={15} /> <span className="truncate">{prev.label}</span></button> : <span />}
            {next && <button type="button" onClick={() => select(next.key)} className="btn-primary btn-sm max-w-[48%]"><span className="truncate">{next.label}</span> <Icon name="arrowR" size={15} /></button>}
          </div>
        </div>
      </div>
    </article>
  );
}