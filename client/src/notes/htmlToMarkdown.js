/**
 * ==========================================================
 * notes/htmlToMarkdown.js
 * ----------------------------------------------------------
 * Turns rich text pasted from Word, Google Docs, ChatGPT or a
 * web page into the Markdown the notes editor uses, so bold
 * text, headings, lists, tables and links keep their structure
 * instead of being flattened to plain text.
 * ==========================================================
 */

const BULLET = /^[\u2022\u00b7\u25aa\u25cf\u25e6\u2023\u2043o\-\u2013]\s+/;
const NUMBER = /^(\d+)[.)]\s+/;

const isBlockTag = (t) =>
  /^(P|DIV|H[1-6]|UL|OL|LI|BLOCKQUOTE|PRE|TABLE|THEAD|TBODY|TR|HR|SECTION|ARTICLE|HEADER|FOOTER)$/.test(t);

const styleOf = (el) => (el.getAttribute?.('style') || '').toLowerCase();
const isBoldStyle = (st) => /font-weight:\s*(bold|[6-9]00)/.test(st);
const isItalicStyle = (st) => /font-style:\s*italic/.test(st);

// Put the markers around the text, keeping surrounding spaces outside them
const wrap = (text, mark) => {
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!m[2]) return text;
  if (m[2].startsWith(mark) && m[2].endsWith(mark) && m[2].length > mark.length * 2) return text;
  return `${m[1]}${mark}${m[2]}${mark}${m[3]}`;
};

function inline(node) {
  if (node.nodeType === 3) return node.nodeValue.replace(/[\s\u00a0]+/g, ' ');
  if (node.nodeType !== 1) return '';

  const tag = node.tagName;
  if (tag === 'BR') return '\n';
  if (/^(SCRIPT|STYLE|META|LINK|TITLE)$/.test(tag)) return '';

  const kids = () => Array.from(node.childNodes).map(inline).join('');
  const st = styleOf(node);

  if (tag === 'IMG') {
    const src = node.getAttribute('src') || '';
    return /^https:\/\//i.test(src) ? `![${(node.getAttribute('alt') || '').replace(/[[\]]/g, '')}](${src})` : '';
  }
  if (tag === 'A') {
    const href = node.getAttribute('href') || '';
    const text = kids().trim();
    return /^https?:\/\//i.test(href) && text ? `[${text}](${href})` : kids();
  }
  if (tag === 'CODE') return `\`${node.textContent}\``;

  let out = kids();
  if (tag === 'B' || tag === 'STRONG' || isBoldStyle(st)) out = wrap(out, '**');
  if (tag === 'I' || tag === 'EM' || isItalicStyle(st)) out = wrap(out, '*');
  return out;
}

// Text of an element's inline content, ignoring nested lists
const inlineWithoutLists = (el) =>
  Array.from(el.childNodes)
    .filter((n) => !(n.nodeType === 1 && /^(UL|OL)$/.test(n.tagName)))
    .map((n) => (n.nodeType === 1 && /^(P|DIV)$/.test(n.tagName) ? `${inline(n)} ` : inline(n)))
    .join('')
    .replace(/[ \t]+/g, ' ')
    .trim();

function list(el, depth) {
  const ordered = el.tagName === 'OL';
  let n = parseInt(el.getAttribute('start') || '1', 10) || 1;
  const pad = '  '.repeat(depth);
  const lines = [];

  Array.from(el.children).forEach((li) => {
    if (li.tagName !== 'LI') return;
    lines.push(`${pad}${ordered ? `${n}.` : '-'} ${inlineWithoutLists(li)}`);
    n += 1;
    Array.from(li.children).forEach((c) => {
      if (/^(UL|OL)$/.test(c.tagName)) lines.push(list(c, depth + 1));
    });
  });
  return lines.join('\n');
}

function table(el) {
  const rows = Array.from(el.querySelectorAll('tr')).map((tr) =>
    Array.from(tr.children)
      .filter((c) => /^(TD|TH)$/.test(c.tagName))
      .map((c) => inline(c).replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim())
  );
  if (!rows.length) return '';
  const cols = Math.max(...rows.map((r) => r.length));
  const pad = (r) => [...r, ...Array(cols - r.length).fill('')];
  const line = (r) => `| ${pad(r).join(' | ')} |`;
  return [line(rows[0]), `| ${Array(cols).fill('---').join(' | ')} |`, ...rows.slice(1).map(line)].join('\n');
}

// Word marks list paragraphs with mso-list styles and a typed bullet / number
function wordListLine(el, text) {
  const st = styleOf(el);
  const cls = el.getAttribute('class') || '';
  if (!/MsoListParagraph/i.test(cls) && !/mso-list/.test(st)) return null;
  const lvl = parseInt((st.match(/level(\d+)/) || [])[1] || '1', 10) - 1;
  const pad = '  '.repeat(Math.max(0, lvl));
  if (BULLET.test(text)) return `${pad}- ${text.replace(BULLET, '')}`;
  const num = text.match(NUMBER);
  if (num) return `${pad}${num[1]}. ${text.replace(NUMBER, '')}`;
  return null;
}

function blocks(parent, out) {
  let buf = '';
  const flush = () => {
    const t = buf.replace(/[ \t]+\n/g, '\n').trim();
    if (t) out.push(t);
    buf = '';
  };

  Array.from(parent.childNodes).forEach((node) => {
    // An inline-looking wrapper (e.g. Google Docs' <b>) that holds paragraphs is a container
    const wrapsBlocks =
      node.nodeType === 1 &&
      !isBlockTag(node.tagName) &&
      node.querySelector('p,div,h1,h2,h3,h4,h5,h6,ul,ol,table,blockquote,pre,hr');
    if (wrapsBlocks) {
      flush();
      blocks(node, out);
      return;
    }
    if (node.nodeType === 3 || (node.nodeType === 1 && !isBlockTag(node.tagName))) {
      buf += inline(node);
      return;
    }
    if (node.nodeType !== 1) return;
    flush();

    const tag = node.tagName;
    if (/^H[1-6]$/.test(tag)) {
      const level = Math.min(Number(tag[1]), 3);
      const text = inline(node).replace(/\s+/g, ' ').replace(/\*\*/g, '').trim();
      if (text) out.push(`${'#'.repeat(level)} ${text}`);
    } else if (tag === 'UL' || tag === 'OL') {
      out.push(list(node, 0));
    } else if (tag === 'TABLE') {
      out.push(table(node));
    } else if (tag === 'HR') {
      out.push('---');
    } else if (tag === 'PRE') {
      out.push('```\n' + node.textContent.replace(/\n$/, '') + '\n```');
    } else if (tag === 'BLOCKQUOTE') {
      const inner = [];
      blocks(node, inner);
      out.push(inner.map((b) => (typeof b === 'string' ? b : b.text)).join('\n\n').split('\n').map((l) => `> ${l}`).join('\n'));
    } else if (tag === 'P') {
      const text = inline(node).replace(/[ \t]+/g, ' ').trim();
      if (!text) return;
      const word = wordListLine(node, text);
      out.push(word ? { text: word, wordList: true } : text);
    } else if (tag === 'LI') {
      out.push(`- ${inlineWithoutLists(node)}`);
    } else {
      // DIV / SECTION / TR etc.: look inside
      const hasBlocks = Array.from(node.children).some((c) => isBlockTag(c.tagName));
      if (hasBlocks) blocks(node, out);
      else {
        const text = inline(node).replace(/[ \t]+/g, ' ').trim();
        if (text) out.push(text);
      }
    }
  });
  flush();
}

export function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const out = [];
  blocks(doc.body, out);

  // Word list paragraphs stay together as one list; everything else is separated by a blank line
  let md = '';
  out.forEach((b, i) => {
    const text = typeof b === 'string' ? b : b.text;
    const joined = typeof b !== 'string' && typeof out[i - 1] !== 'string' && out[i - 1];
    if (i === 0) md = text;
    else md += (joined ? '\n' : '\n\n') + text;
  });
  return md.replace(/\n{3,}/g, '\n\n').trim();
}

// Only convert when the clipboard HTML really carries structure
export const hasRichStructure = (html = '') =>
  /<(b|strong|h[1-6]|li|table|em|i)[\s>]/i.test(html);