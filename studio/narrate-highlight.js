// Shared live narration text highlighter for SeOtes Studio
// Default color: soft light pink (#fbcfe8) — customizable by user preferences.

export const DEFAULT_HIGHLIGHT_COLOR = '#fbcfe8';

export const HIGHLIGHT_SWATCHES = [
  { name: 'Light Pink', hex: '#fbcfe8' },
  { name: 'Blush Rose', hex: '#fecdd3' },
  { name: 'Soft Peach', hex: '#fed7aa' },
  { name: 'Sunny Yellow', hex: '#fef08a' },
  { name: 'Mint Green', hex: '#bbf7d0' },
  { name: 'Sky Blue', hex: '#bae6fd' },
  { name: 'Lavender', hex: '#e9d5ff' }
];

export function normalizeHexColor(hex) {
  if (typeof hex !== 'string') return DEFAULT_HIGHLIGHT_COLOR;
  const c = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(c)) {
    return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`.toLowerCase();
  }
  return DEFAULT_HIGHLIGHT_COLOR;
}

export function hexToRgba(hex, alpha = 1) {
  const h = normalizeHexColor(hex).slice(1);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// Returns crisp dark or white ink color for any chosen highlight background
export function getContrastInk(hex) {
  const h = normalizeHexColor(hex).slice(1);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56 ? '#1f1629' : '#ffffff';
}

// Apply user's preferred highlight color as CSS variables on root (and optional container)
export function applyHighlightThemeVars(colorHex, root = document.documentElement) {
  const color = normalizeHexColor(colorHex);
  root.style.setProperty('--narrate-hl-bg', color);
  root.style.setProperty('--narrate-hl-fg', getContrastInk(color));
  root.style.setProperty('--narrate-hl-glow', hexToRgba(color, 0.55));
  root.style.setProperty('--narrate-hl-sentence', hexToRgba(color, 0.32));
}

// Build an exact character-offset map of every visible text node inside containers
export function collectTextMap(containers) {
  const textParts = [];
  const segments = [];
  let cursor = 0;

  const isBlockTag = (tag) => /^(P|DIV|H1|H2|H3|H4|H5|H6|LI|BLOCKQUOTE|FIGCAPTION|TD|TH|BR|TR)$/i.test(tag || '');

  const walk = (node) => {
    if (!node) return;
    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName;
      if (/^(SVG|SCRIPT|STYLE|NOSCRIPT|MATH)$/i.test(tag)) return;
      if (tag === 'BR') {
        if (textParts.length && !/\s$/.test(textParts[textParts.length - 1])) {
          textParts.push(' ');
          cursor += 1;
        }
        return;
      }
      const prevLen = cursor;
      for (let child = node.firstChild; child; child = child.nextSibling) {
        walk(child);
      }
      if (isBlockTag(tag) && cursor > prevLen) {
        const last = textParts[textParts.length - 1] || '';
        if (!/\s$/.test(last)) {
          textParts.push(' ');
          cursor += 1;
        }
      }
      return;
    }
    if (node.nodeType === Node.TEXT_NODE) {
      const val = node.nodeValue || '';
      if (!val.length) return;
      // Only include nodes that aren't purely hidden whitespace before first visible char
      const start = cursor;
      segments.push({ node, start, end: start + val.length });
      textParts.push(val);
      cursor += val.length;
    }
  };

  containers.forEach((el, idx) => {
    if (!el) return;
    if (idx > 0 && textParts.length && !/\s$/.test(textParts[textParts.length - 1])) {
      textParts.push(' ');
      cursor += 1;
    }
    walk(el);
  });

  return {
    text: textParts.join(''),
    segments
  };
}

// Cleanly unwrap all narration highlight spans without disturbing surrounding HTML/SVGs
export function clearHighlights(containers = []) {
  const roots = containers.length ? containers : [document];
  roots.forEach((root) => {
    if (!root) return;
    const marks = root.querySelectorAll('mark.narrate-hl, mark.narrate-hl-sentence');
    if (!marks.length) return;
    const parents = new Set();
    marks.forEach((m) => {
      const p = m.parentNode;
      if (!p) return;
      parents.add(p);
      while (m.firstChild) p.insertBefore(m.firstChild, m);
      p.removeChild(m);
    });
    parents.forEach((p) => { try { p.normalize(); } catch {} });
  });
}

function findSentenceBounds(text, idx) {
  const pos = Math.max(0, Math.min(text.length - 1, idx));
  let start = pos;
  while (start > 0 && !/[.!?;\n]/.test(text[start - 1])) start -= 1;
  while (start < text.length && /\s/.test(text[start])) start += 1;

  let end = pos;
  while (end < text.length && !/[.!?;\n]/.test(text[end])) end += 1;
  if (end < text.length && /[.!?]/.test(text[end])) end += 1;
  return { start, end };
}

function findWordBounds(text, idx, charLength) {
  if (charLength && charLength > 0) {
    return { start: idx, end: Math.min(text.length, idx + charLength) };
  }
  let start = Math.max(0, Math.min(text.length - 1, idx));
  while (start > 0 && /\S/.test(text[start - 1])) start -= 1;
  let end = Math.max(start, idx);
  while (end < text.length && /\S/.test(text[end])) end += 1;
  return { start, end };
}

function wrapSpanInMap(segments, rangeStart, rangeEnd, className) {
  // Iterate backwards so splitting text nodes never invalidates earlier segment indices
  const touched = [];
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    if (seg.end <= rangeStart || seg.start >= rangeEnd) continue;
    const node = seg.node;
    if (!node || !node.parentNode) continue;
    const localStart = Math.max(0, rangeStart - seg.start);
    const localEnd = Math.min(node.nodeValue.length, rangeEnd - seg.start);
    if (localEnd <= localStart) continue;

    // Split text node cleanly into [before][target][after]
    let target = node;
    if (localEnd < target.nodeValue.length) {
      target.splitText(localEnd);
    }
    if (localStart > 0) {
      target = target.splitText(localStart);
    }
    const mark = document.createElement('mark');
    mark.className = className;
    target.parentNode.insertBefore(mark, target);
    mark.appendChild(target);
    touched.push(mark);
  }
  return touched;
}

// Live highlighter controller bound to one or more .page-body containers
export class NarrationHighlighter {
  constructor(containers = []) {
    this.containers = containers.filter(Boolean);
    this.text = '';
    this.originalHtml = this.containers.map((el) => ({ el, html: el.innerHTML }));
  }

  getText() {
    const { text } = collectTextMap(this.containers);
    this.text = text;
    return text;
  }

  clear() {
    clearHighlights(this.containers);
  }

  highlightAt(charIndex, charLength = 0, opts = {}) {
    const { enabled = true, mode = 'word' } = opts;
    this.clear();
    if (!enabled || !this.containers.length) return;

    // Re-index fresh text nodes after clearing so offsets always stay exact
    const { text, segments } = collectTextMap(this.containers);
    if (!text.length || charIndex < 0 || charIndex >= text.length) return;

    // If word mode: lightly tint the active sentence AND pop the active word
    if (mode === 'sentence') {
      const sent = findSentenceBounds(text, charIndex);
      const marks = wrapSpanInMap(segments, sent.start, sent.end, 'narrate-hl');
      marks[marks.length - 1]?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      return;
    }

    const word = findWordBounds(text, charIndex, charLength);
    // Apply word highlight first, then sentence tint (wait: do sentence only on separate pass to keep node map valid!)
    const sent = findSentenceBounds(text, charIndex);
    if (sent.end > sent.start) {
      wrapSpanInMap(segments, sent.start, sent.end, 'narrate-hl-sentence');
      // Re-map after wrapping sentence so word wrapping lands on the exact split node
      const fresh = collectTextMap(this.containers);
      const marks = wrapSpanInMap(fresh.segments, word.start, word.end, 'narrate-hl');
      marks[marks.length - 1]?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    } else {
      const marks = wrapSpanInMap(segments, word.start, word.end, 'narrate-hl');
      marks[marks.length - 1]?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    }
  }
}

// Persistent user preference helpers (remembered across projects)
const PREF_KEY_COLOR = 'seotesNarrationHighlightColor';
const PREF_KEY_ENABLED = 'seotesNarrationHighlightEnabled';
const PREF_KEY_MODE = 'seotesNarrationHighlightMode';

export function loadHighlightPrefs() {
  return {
    color: normalizeHexColor(localStorage.getItem(PREF_KEY_COLOR) || DEFAULT_HIGHLIGHT_COLOR),
    enabled: localStorage.getItem(PREF_KEY_ENABLED) !== 'false',
    mode: localStorage.getItem(PREF_KEY_MODE) === 'sentence' ? 'sentence' : 'word'
  };
}

export function saveHighlightPrefs({ color, enabled, mode }) {
  if (color) localStorage.setItem(PREF_KEY_COLOR, normalizeHexColor(color));
  if (typeof enabled === 'boolean') localStorage.setItem(PREF_KEY_ENABLED, String(enabled));
  if (mode) localStorage.setItem(PREF_KEY_MODE, mode === 'sentence' ? 'sentence' : 'word');
}
