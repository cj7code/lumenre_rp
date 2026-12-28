/**
 * ==========================================================
 * notes/sections.js
 * ----------------------------------------------------------
 * Splits a note (Markdown) into the parts the student reader
 * shows:
 *
 *   pinned    Introduction / Objectives (and any text before the
 *             first heading). They are shown above EVERY section.
 *   sections  Definitions, Components, Types, Layers ... each one
 *             becomes a clickable title in the left menu.
 *
 * Nothing special is needed when writing a note: every heading at
 * the main level (usually "##") starts a new section.
 * ==========================================================
 */

// Headings that are always shown above the section you click
const PINNED = /^(?:\d+[.)]\s*)?(?:introduction|intro|overview|(?:aims? and )?(?:learning )?(?:objectives?|outcomes?)|aims?|goals?)\s*:?$/i;

const clean = (t) => t.replace(/\*\*|__|`/g, '').replace(/\s+/g, ' ').trim();
const slug = (t, i) => `${i + 1}-${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}`;

export function splitNote(body = '') {
  const lines = String(body).replace(/\r\n?/g, '\n').split('\n');

  // headings outside code blocks
  let fenced = false;
  const heads = [];
  lines.forEach((line, i) => {
    if (/^```/.test(line)) { fenced = !fenced; return; }
    if (fenced) return;
    const m = line.match(/^(#{1,3})\s+(.*?)\s*#*\s*$/);
    if (m) heads.push({ i, level: m[1].length, title: clean(m[2]) });
  });

  if (!heads.length) return { ok: false, pinned: [], sections: [] };

  // The section level is the first heading level used at least twice
  // ("# Title" once, then many "## Definitions", "## Types" ...)
  const count = { 1: 0, 2: 0, 3: 0 };
  heads.forEach((h) => { count[h.level] += 1; });
  const level = [1, 2, 3].find((l) => count[l] >= 2) || Math.min(...heads.map((h) => h.level));

  const marks = heads.filter((h) => h.level === level);
  const prefaceEnd = marks[0].i;

  // text before the first section heading (the note's own title line is dropped)
  const preface = lines
    .slice(0, prefaceEnd)
    .filter((l) => !/^#{1,3}\s/.test(l) || Number(l.match(/^#+/)[0].length) >= level)
    .join('\n')
    .trim();

  const parts = marks.map((h, k) => {
    const end = k + 1 < marks.length ? marks[k + 1].i : lines.length;
    return { title: h.title, source: lines.slice(h.i + 1, end).join('\n').trim() };
  });

  const pinned = [];
  if (preface) pinned.push({ id: 'preface', title: '', source: preface });

  const sections = [];
  parts.forEach((p) => {
    if (PINNED.test(p.title)) pinned.push({ id: `p-${pinned.length}`, title: p.title.replace(/^\d+[.)]\s*/, '').replace(/:\s*$/, ''), source: p.source });
    else sections.push({ id: slug(p.title, sections.length), title: p.title, source: p.source });
  });

  return { ok: sections.length >= 1, pinned, sections };
}