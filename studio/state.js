import { createSampleBook } from './sample-book.js';

export const PAGE_SIZES = {
  a4: { label: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  a5: { label: 'A5 Book (148 × 210 mm)', widthMm: 148, heightMm: 210 },
  letter: { label: 'US Letter (8.5 × 11 in)', widthMm: 215.9, heightMm: 279.4 },
  trade6x9: { label: 'Trade Book (6 × 9 in)', widthMm: 152.4, heightMm: 228.6 },
  square: { label: 'Square Story (200 × 200 mm)', widthMm: 200, heightMm: 200 },
  landscape: { label: 'Picture Book (260 × 185 mm)', widthMm: 260, heightMm: 185 },
  custom: { label: 'Custom Size', widthMm: 148, heightMm: 210 }
};

export const FONT_CHOICES = [
  { label: 'Georgia (Book Serif)', value: 'Georgia, serif' },
  { label: 'Garamond (Classic)', value: '"EB Garamond", Garamond, "Times New Roman", serif' },
  { label: 'Palatino (Literary)', value: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Segoe UI (Modern Sans)', value: '"Segoe UI", system-ui, sans-serif' },
  { label: 'Calibri (Clean Word)', value: 'Calibri, "Segoe UI", sans-serif' },
  { label: 'Trebuchet MS (Story)', value: '"Trebuchet MS", sans-serif' },
  { label: 'Courier New (Typewriter)', value: '"Courier New", Courier, monospace' }
];

export const BGM_PRESETS = [
  { id: 'none', name: 'None (Silent)', mood: 'Silence' },
  { id: 'forest', name: 'Enchanted Forest', mood: 'Warm airy pad & chimes' },
  { id: 'rainy', name: 'Rainy Library', mood: 'Soft rain texture & lo-fi hum' },
  { id: 'starlight', name: 'Starlight Lullaby', mood: 'Dreamy celesta arpeggio' },
  { id: 'mystery', name: 'Mystery Manor', mood: 'Deep cello drone & pulses' },
  { id: 'fireplace', name: 'Warm Fireplace', mood: 'Gentle hearth crackle & chord' },
  { id: 'ocean', name: 'Ocean Drift', mood: 'Rolling coastal waves & pad' }
];

export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getPageDimensionsMm(layout) {
  const preset = PAGE_SIZES[layout.pageSize] || PAGE_SIZES.a5;
  let w = layout.pageSize === 'custom' ? (Number(layout.customWidthMm) || 148) : preset.widthMm;
  let h = layout.pageSize === 'custom' ? (Number(layout.customHeightMm) || 210) : preset.heightMm;
  if (layout.orientation === 'landscape' && w < h) [w, h] = [h, w];
  if (layout.orientation === 'portrait' && w > h) [w, h] = [h, w];
  return { widthMm: w, heightMm: h };
}

export function mmToPx(mm) {
  // 96 DPI CSS standard (25.4 mm = 1 inch = 96px)
  return mm * (96 / 25.4);
}

export function mmToIn(mm) {
  return mm / 25.4;
}

export function toRoman(num) {
  if (!num || num <= 0) return '';
  const map = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']
  ];
  let n = Math.floor(num);
  let out = '';
  for (const [val, sym] of map) {
    while (n >= val) { out += sym; n -= val; }
  }
  return out;
}

export function toAlpha(num) {
  if (!num || num <= 0) return '';
  let n = Math.floor(num);
  let out = '';
  while (n > 0) {
    n -= 1;
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26);
  }
  return out;
}

export function formatPageNumber(num, format) {
  switch (format) {
    case 'none': return '';
    case 'roman-lower': return toRoman(num).toLowerCase();
    case 'roman-upper': return toRoman(num);
    case 'alpha-lower': return toAlpha(num).toLowerCase();
    case 'alpha-upper': return toAlpha(num);
    case 'arabic':
    default: return String(num);
  }
}

export function computePaginationInfo(book) {
  const sectionsById = Object.fromEntries(book.sections.map((s) => [s.id, s]));
  const chaptersById = Object.fromEntries(book.chapters.map((c) => [c.id, c]));
  const totalPages = book.pages.length;

  const pageMeta = [];
  let runningNum = 0;
  let lastSectionId = null;

  for (let i = 0; i < book.pages.length; i++) {
    const page = book.pages[i];
    const section = sectionsById[page.sectionId] || book.sections[0] || {
      id: 'default', name: 'Section 1', numberingFormat: 'arabic', restartNumbering: true, startNumber: 1, showHeaderFooter: true
    };
    const chapter = chaptersById[page.chapterId] || book.chapters[0] || { id: 'default', title: '', number: '' };

    if (section.id !== lastSectionId) {
      if (section.restartNumbering || lastSectionId === null) {
        runningNum = (Number(section.startNumber) || 1) - 1;
      }
      lastSectionId = section.id;
    }

    if (section.numberingFormat !== 'none') {
      runningNum += 1;
    }

    const displayNumber = section.numberingFormat === 'none'
      ? ''
      : formatPageNumber(runningNum, section.numberingFormat);

    // Odd/Even follows real book pagination (index 0 = right-hand cover / recto = odd)
    const isOdd = (i % 2) === 0;
    const side = isOdd ? 'odd' : 'even';

    // Determine effective header/footer visibility
    const showHF = book.headerFooter.enabled &&
      section.showHeaderFooter !== false &&
      !page.hideHeaderFooter;

    pageMeta.push({
      index: i,
      pageId: page.id,
      physicalNumber: i + 1,
      totalPages,
      logicalNumber: runningNum,
      displayNumber,
      numberingFormat: section.numberingFormat,
      isOdd,
      side,
      section,
      chapter,
      showHeaderFooter: showHF
    });
  }

  // Count numbered pages per section for {{sectionPages}}
  const numberedInSection = {};
  for (const m of pageMeta) {
    if (m.numberingFormat !== 'none') {
      numberedInSection[m.section.id] = (numberedInSection[m.section.id] || 0) + 1;
    }
  }
  for (const m of pageMeta) {
    m.sectionTotal = numberedInSection[m.section.id] || m.totalPages;
  }

  return pageMeta;
}

export function resolveTokenText(template, book, meta) {
  if (!template) return '';
  const today = new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  const ch = meta.chapter || {};
  const chapterLabel = ch.number ? `Chapter ${ch.number}: ${ch.title}` : (ch.title || '');
  return String(template)
    .replace(/\{\{\s*page\s*\}\}/gi, meta.displayNumber || String(meta.physicalNumber))
    .replace(/\{\{\s*physPage\s*\}\}/gi, String(meta.physicalNumber))
    .replace(/\{\{\s*totalPages\s*\}\}/gi, String(meta.totalPages))
    .replace(/\{\{\s*sectionPages\s*\}\}/gi, String(meta.sectionTotal || meta.totalPages))
    .replace(/\{\{\s*chapter\s*\}\}/gi, chapterLabel)
    .replace(/\{\{\s*chapterTitle\s*\}\}/gi, ch.title || '')
    .replace(/\{\{\s*chapterNum\s*\}\}/gi, ch.number || '')
    .replace(/\{\{\s*section\s*\}\}/gi, meta.section ? meta.section.name : '')
    .replace(/\{\{\s*bookTitle\s*\}\}/gi, book.metadata.title || '')
    .replace(/\{\{\s*subtitle\s*\}\}/gi, book.metadata.subtitle || '')
    .replace(/\{\{\s*author\s*\}\}/gi, book.metadata.author || '')
    .replace(/\{\{\s*publisher\s*\}\}/gi, book.metadata.publisher || '')
    .replace(/\{\{\s*year\s*\}\}/gi, book.metadata.year || String(new Date().getFullYear()))
    .replace(/\{\{\s*date\s*\}\}/gi, today);
}

export function getEffectiveHeaderFooter(book, meta) {
  const hf = book.headerFooter;
  const page = book.pages[meta.index];
  if (!hf.enabled || !meta.showHeaderFooter) return { header: null, footer: null };

  let slotKey = 'odd';
  if (hf.differentFirstPage && page.isChapterStart) {
    slotKey = 'first';
  } else if (hf.differentOddEven && !meta.isOdd) {
    slotKey = 'even';
  }

  const headerTpl = (page.headerOverride || hf.header[slotKey] || hf.header.odd);
  const footerTpl = (page.footerOverride || hf.footer[slotKey] || hf.footer.odd);

  return {
    slotKey,
    header: {
      left: resolveTokenText(headerTpl.left, book, meta),
      center: resolveTokenText(headerTpl.center, book, meta),
      right: resolveTokenText(headerTpl.right, book, meta)
    },
    footer: {
      left: resolveTokenText(footerTpl.left, book, meta),
      center: resolveTokenText(footerTpl.center, book, meta),
      right: resolveTokenText(footerTpl.right, book, meta)
    }
  };
}

export function stripHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html || '';
  return (div.textContent || div.innerText || '').replace(/\s+/g, ' ').trim();
}

export function getBookStats(book) {
  let words = 0;
  let chars = 0;
  for (const p of book.pages) {
    const t = stripHtml(p.html);
    chars += t.length;
    if (t) words += t.split(/\s+/).filter(Boolean).length;
  }
  const readingMins = Math.max(1, Math.ceil(words / 220));
  return { pages: book.pages.length, chapters: book.chapters.length, words, chars, readingMins };
}

export function createBlankBook(title = 'Untitled Book', author = '') {
  const secFront = uid('sec');
  const secBody = uid('sec');
  const ch1 = uid('ch');
  return {
    schemaVersion: 2,
    id: uid('book'),
    metadata: {
      title,
      subtitle: '',
      author: author || 'Author Name',
      edition: 'First Edition',
      publisher: 'SeOtes Press',
      isbn: '',
      year: String(new Date().getFullYear()),
      language: 'en-US'
    },
    layout: {
      pageSize: 'a5',
      customWidthMm: 148,
      customHeightMm: 210,
      orientation: 'portrait',
      spreadMode: true,
      showGuides: true,
      showBleed: false,
      bleedMm: 3,
      gutterMm: 6,
      margins: { top: 20, bottom: 20, left: 18, right: 18, inner: 22, outer: 16 },
      mirrorMargins: true,
      headerHeightMm: 12,
      footerHeightMm: 12,
      defaultFont: 'Georgia, serif',
      defaultFontSizePt: 11,
      defaultLineHeight: 1.62,
      paperColor: '#fffdf8',
      accentColor: '#6d28d9'
    },
    headerFooter: {
      enabled: true,
      differentFirstPage: true,
      differentOddEven: true,
      showRuleLine: true,
      fontFamily: 'Georgia, serif',
      fontSizePt: 9,
      color: '#6b6275',
      header: {
        odd: { left: '{{bookTitle}}', center: '', right: '{{chapter}}' },
        even: { left: '{{chapter}}', center: '', right: '{{bookTitle}}' },
        first: { left: '', center: '', right: '' }
      },
      footer: {
        odd: { left: '{{author}}', center: '', right: 'Page {{page}}' },
        even: { left: 'Page {{page}}', center: '', right: '{{section}}' },
        first: { left: '', center: '{{page}}', right: '' }
      }
    },
    audioSettings: {
      bgmEnabled: true,
      bgmMasterVolume: 0.35,
      crossfadeSeconds: 2.0,
      duckWhileNarrating: true,
      duckRatio: 0.25,
      flipSoundEnabled: true,
      narrationMode: 'tts',
      ttsRate: 1.0,
      ttsPitch: 1.0,
      ttsVoice: '',
      autoAdvanceOnNarrationEnd: true,
      narrationHighlightEnabled: true,
      narrationHighlightColor: '#fbcfe8',
      narrationHighlightMode: 'word'
    },
    sections: [
      { id: secFront, name: 'Cover', numberingFormat: 'none', restartNumbering: true, startNumber: 1, showHeaderFooter: false },
      { id: secBody, name: 'Main Story', numberingFormat: 'arabic', restartNumbering: true, startNumber: 1, showHeaderFooter: true }
    ],
    chapters: [
      {
        id: ch1, number: '1', title: 'Opening Chapter', sectionId: secBody,
        bgm: { type: 'preset', presetId: 'none', name: 'None (Silent)', volume: 0.6, loop: true, dataUrl: '' }
      }
    ],
    pages: [
      {
        id: uid('pg'), kind: 'cover', sectionId: secFront, chapterId: ch1,
        isChapterStart: false, hideHeaderFooter: true, columns: 1, dropCap: false,
        backgroundColor: '#1f1135', textColor: '#fef3c7', borderStyle: 'ornate',
        html: `<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;height:100%;gap:16px;">
          <p style="letter-spacing:0.25em;font-size:9pt;text-transform:uppercase;color:#f9a8d4;">New Story Book</p>
          <h1 style="font-size:26pt;color:#fef3c7;">${escapeHtml(title)}</h1>
          <div style="width:64px;height:2px;background:#f59e0b;margin:8px auto;"></div>
          <p style="font-size:11pt;color:#ddd6fe;">${escapeHtml(author || 'Author Name')}</p>
        </div>`,
        narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
      },
      {
        id: uid('pg'), kind: 'body', sectionId: secBody, chapterId: ch1,
        isChapterStart: true, hideHeaderFooter: false, columns: 1, dropCap: true,
        backgroundColor: '#fffdf8', textColor: '#1f1629', borderStyle: 'none',
        html: `<p class="chapter-kicker">Chapter One</p><h2 class="chapter-heading">Opening Chapter</h2><p>Begin writing your story here. You can format text from the ribbon, add columns, drop caps, images, custom headers and footers, chapter background music, and narration.</p>`,
        narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
      }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

export function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// IndexedDB persistence (supports large embedded audio/images cleanly)
const DB_NAME = 'SeOtesStudioDB';
const DB_STORE = 'projects';
const CURRENT_KEY = 'autosave-current';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DB_STORE)) db.createObjectStore(DB_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveAutosave(book) {
  try {
    const db = await openDB();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(book, CURRENT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return true;
  } catch {
    try {
      localStorage.setItem('seotesStudioAutosave', JSON.stringify(book));
      return true;
    } catch {
      return false;
    }
  }
}

export async function loadAutosave() {
  try {
    const db = await openDB();
    const data = await new Promise((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readonly');
      const req = tx.objectStore(DB_STORE).get(CURRENT_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    if (data && data.schemaVersion && Array.isArray(data.pages) && data.pages.length) return data;
  } catch {}
  try {
    const raw = localStorage.getItem('seotesStudioAutosave');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.pages) && parsed.pages.length) return parsed;
    }
  } catch {}
  return createSampleBook();
}

export function getLegacySeotesNotes() {
  try {
    const raw = localStorage.getItem('seotesNotes');
    if (!raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((n) => n && typeof n === 'object') : [];
  } catch {
    return [];
  }
}
