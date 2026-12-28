/**
 * ==========================================================
 * notes/Markdown.jsx
 * ----------------------------------------------------------
 * SAFE Markdown renderer for notes.
 *
 * It builds React elements directly (never innerHTML) and only
 * allows http(s) links and https images, so note content cannot
 * inject scripts or unsafe URLs.
 *
 * Supported: # headings, paragraphs, **bold**, *italic*, `code`,
 * ``` code blocks ```, nested bullet / numbered lists (numbers keep
 * their original values), > quotes, tables, ---, [text](https://..)
 * and ![alt](https://..)
 *
 * Reading text is justified (see notes.css) and bold text stays bold,
 * so AI-written notes look the way they were written.
 * ==========================================================
 */

import { Fragment } from "react";
import "./notes.css";

const safeLink = (u) => (/^https?:\/\/[^\s]+$/i.test(u) ? u : null);
const safeImage = (u) => (/^https:\/\/[^\s]+$/i.test(u) ? u : null);

const INLINE = /(!\[[^\]]*\]\([^)\s]+\)|\[[^\]]+\]\([^)\s]+\)|\*\*[^*\s][\s\S]*?\*\*|\*[^*\s][^*\n]*\*|`[^`\n]+`)/g;
// Escaped characters (\*, \_, \# ...) are hidden while parsing and restored as plain text
const ESCAPED = /\\([\\`*_{}[\]()#+\-.!>|])/g;
const hide = (t) => t.replace(ESCAPED, (_, c) => String.fromCharCode(0xe000 + c.charCodeAt(0)));
const show = (t) => t.replace(/[\ue000-\ue0ff]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xe000));

function inline(text, keyBase, hidden = false) {
  const src = hidden ? text : hide(text);
  return src.split(INLINE).map((part, i) => {
    const key = `${keyBase}-${i}`;
    if (!part) return null;

    let m = part.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (m) {
      const src = safeImage(m[2]);
      return src ? <img key={key} src={src} alt={show(m[1])} loading="lazy" /> : <Fragment key={key}>{show(part)}</Fragment>;
    }

    m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (m) {
      const href = safeLink(m[2]);
      return href
        ? <a key={key} href={href} target="_blank" rel="noopener noreferrer">{inline(m[1], key, true)}</a>
        : <Fragment key={key}>{show(m[1])}</Fragment>;
    }

    m = part.match(/^\*\*([\s\S]+)\*\*$/);
    if (m) return <strong key={key}>{inline(m[1], key, true)}</strong>;

    m = part.match(/^\*([^*\n]+)\*$/);
    if (m) return <em key={key}>{inline(m[1], key, true)}</em>;

    m = part.match(/^`([^`\n]+)`$/);
    if (m) return <code key={key}>{show(m[1])}</code>;

    return <Fragment key={key}>{show(part)}</Fragment>;
  });
}

const LI = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const RULE = /^\s*(---+|\*\*\*+|___+)\s*$/;
const SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
// Split a table row on "|" (a "\\|" is a literal pipe) without regex lookbehind (older Safari)
const cells = (l) => {
  const row = l.trim().replace(/^\|/, "").replace(/\|$/, "");
  const out = [];
  let cur = "";
  for (let k = 0; k < row.length; k += 1) {
    if (row[k] === "\\" && row[k + 1] === "|") { cur += "|"; k += 1; }
    else if (row[k] === "|") { out.push(cur.trim()); cur = ""; }
    else cur += row[k];
  }
  out.push(cur.trim());
  return out;
};

// Build a nested list tree from flat items [{indent, ordered, num, text}]
function buildList(items, start, indent) {
  const list = { ordered: items[start].ordered, start: items[start].num, items: [] };
  let i = start;
  while (i < items.length) {
    const it = items[i];
    if (it.indent < indent) break;
    if (it.indent > indent) {
      if (!list.items.length) { i += 1; continue; }
      const [sub, next] = buildList(items, i, it.indent);
      list.items[list.items.length - 1].children.push(sub);
      i = next;
    } else {
      if (list.items.length && it.ordered !== list.ordered) break; // bullets -> numbers starts a new list
      list.items.push({ text: it.text, children: [] });
      i += 1;
    }
  }
  return [list, i];
}

export function parseBlocks(source = "") {
  const lines = String(source).replace(/\r\n?/g, "\n").replace(/\t/g, "  ").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i += 1; continue; }

    // fenced code
    if (/^```/.test(line)) {
      const code = [];
      i += 1;
      while (i < lines.length && !/^```/.test(lines[i])) { code.push(lines[i]); i += 1; }
      i += 1;
      blocks.push({ type: "code", text: code.join("\n") });
      continue;
    }

    // heading
    const h = line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h) { blocks.push({ type: "h", level: Math.min(h[1].length, 3), text: h[2] }); i += 1; continue; }

    // rule
    if (RULE.test(line)) { blocks.push({ type: "hr" }); i += 1; continue; }

    // table
    if (line.includes("|") && i + 1 < lines.length && SEP.test(lines[i + 1]) && lines[i + 1].includes("-")) {
      const head = cells(line);
      const rows = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) { rows.push(cells(lines[i])); i += 1; }
      blocks.push({ type: "table", head, rows });
      continue;
    }

    // quote
    if (/^\s*>\s?/.test(line)) {
      const q = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, "")); i += 1; }
      blocks.push({ type: "quote", text: q.join("\n") });
      continue;
    }

    // list (blank lines between items do not end the list)
    if (LI.test(line) && !/^\s*\*\*/.test(line)) {
      const items = [];
      while (i < lines.length) {
        const m = lines[i].match(LI);
        if (m && !/^\s*\*\*/.test(lines[i])) {
          items.push({ raw: m[1].length, indent: m[1].length >= 2 ? Math.round(m[1].length / 2) * 2 : 0, ordered: /\d/.test(m[2]), num: parseInt(m[2], 10) || 1, text: m[3] });
          i += 1;
        } else if (!lines[i].trim()) {
          let j = i;
          while (j < lines.length && !lines[j].trim()) j += 1;
          const next = lines[j] && lines[j].match(LI);
          const last = items[items.length - 1];
          const belongs = next && !/^\s*\*\*/.test(lines[j]) && last &&
            (next[1].length > last.raw || /\d/.test(next[2]) === last.ordered);
          if (belongs) i = j; else break;
        } else if (/^\s{2,}\S/.test(lines[i]) && items.length) {
          items[items.length - 1].text += ` ${lines[i].trim()}`; // wrapped continuation
          i += 1;
        } else break;
      }
      // Normalise indents to levels so mixed 2 / 3 / 4 space indents nest sensibly
      const levels = [...new Set(items.map((x) => x.indent))].sort((a, b) => a - b);
      items.forEach((x) => { x.indent = levels.indexOf(x.indent) * 2; });
      let idx = 0;
      while (idx < items.length) {
        const [tree, next] = buildList(items, idx, items[idx].indent);
        blocks.push({ type: "list", tree });
        idx = next;
      }
      continue;
    }

    // paragraph (until a blank line or another block starts)
    const para = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,6}\s|```|\s*>\s?)/.test(lines[i]) &&
      !(LI.test(lines[i]) && !/^\s*\*\*/.test(lines[i])) &&
      !RULE.test(lines[i])
    ) { para.push(lines[i].replace(/\s{2,}$/, "")); i += 1; }
    blocks.push({ type: "p", text: para.join("\n") });
  }
  return blocks;
}

function renderList(list, key) {
  const Tag = list.ordered ? "ol" : "ul";
  return (
    <Tag key={key} start={list.ordered && list.start > 1 ? list.start : undefined}>
      {list.items.map((it, j) => (
        <li key={j}>
          {inline(it.text, `${key}-${j}`)}
          {it.children.map((c, k) => renderList(c, `${key}-${j}-${k}`))}
        </li>
      ))}
    </Tag>
  );
}

const Lines = ({ text, k }) =>
  text.split("\n").map((ln, j, arr) => (
    <Fragment key={j}>{inline(ln, `${k}-${j}`)}{j < arr.length - 1 && <br />}</Fragment>
  ));

export default function Markdown({ source, className = "" }) {
  const blocks = parseBlocks(source);
  if (!blocks.length) return null;

  return (
    <div className={`note-prose ${className}`}>
      {blocks.map((b, idx) => {
        const key = `b${idx}`;
        switch (b.type) {
          case "h":
            if (b.level === 1) return <h2 key={key}>{inline(b.text, key)}</h2>;
            if (b.level === 2) return <h3 key={key}>{inline(b.text, key)}</h3>;
            return <h4 key={key}>{inline(b.text, key)}</h4>;
          case "hr": return <hr key={key} />;
          case "code": return <pre key={key}><code>{b.text}</code></pre>;
          case "quote": return <blockquote key={key}><Lines text={b.text} k={key} /></blockquote>;
          case "list": return renderList(b.tree, key);
          case "table":
            return (
              <div key={key} className="note-table-wrap">
                <table>
                  <thead><tr>{b.head.map((c, j) => <th key={j}>{inline(c, `${key}h${j}`)}</th>)}</tr></thead>
                  <tbody>
                    {b.rows.map((r, ri) => (
                      <tr key={ri}>{b.head.map((_, ci) => <td key={ci}>{inline(r[ci] || "", `${key}r${ri}c${ci}`)}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          default:
            return <p key={key}><Lines text={b.text} k={key} /></p>;
        }
      })}
    </div>
  );
}