import {
  computePaginationInfo,
  getEffectiveHeaderFooter,
  getPageDimensionsMm,
  mmToIn,
  escapeHtml,
  stripHtml
} from './state.js';
import { renderPageObjectsLayerHtml } from './objects.js';

function getPageMarginMm(book, meta) {
  const m = book.layout.margins || { top: 20, bottom: 20, left: 18, right: 18, inner: 22, outer: 16 };
  if (book.layout.mirrorMargins) {
    return {
      top: m.top ?? 20,
      bottom: m.bottom ?? 20,
      left: meta.isOdd ? (m.inner ?? 22) : (m.outer ?? 16),
      right: meta.isOdd ? (m.outer ?? 16) : (m.inner ?? 22)
    };
  }
  return { top: m.top ?? 20, bottom: m.bottom ?? 20, left: m.left ?? 18, right: m.right ?? 18 };
}

export function buildPrintableHTML(book) {
  const dims = getPageDimensionsMm(book.layout);
  const pageMeta = computePaginationInfo(book);
  const hfCfg = book.headerFooter;
  const isLandscape = book.layout.orientation === 'landscape';

  const pagesHtml = book.pages.map((page, i) => {
    const meta = pageMeta[i];
    const m = getPageMarginMm(book, meta);
    const hf = getEffectiveHeaderFooter(book, meta);
    const bg = page.backgroundColor || book.layout.paperColor || '#fffdf8';
    const fg = page.textColor || '#1f1629';
    const colsClass = page.columns === 2 ? 'cols-2' : (page.columns === 3 ? 'cols-3' : '');
    const dropClass = page.dropCap ? 'drop-cap' : '';
    const borderClass = page.borderStyle && page.borderStyle !== 'none' ? `border-${page.borderStyle}` : '';

    const headerHtml = hf.header ? `
      <div class="p-header ${hfCfg.showRuleLine ? 'ruled' : ''}" style="font-family:${hfCfg.fontFamily};font-size:${hfCfg.fontSizePt}pt;color:${hfCfg.color};">
        <span>${escapeHtml(hf.header.left)}</span>
        <span class="c">${escapeHtml(hf.header.center)}</span>
        <span class="r">${escapeHtml(hf.header.right)}</span>
      </div>` : '';

    const footerHtml = hf.footer ? `
      <div class="p-footer ${hfCfg.showRuleLine ? 'ruled' : ''}" style="font-family:${hfCfg.fontFamily};font-size:${hfCfg.fontSizePt}pt;color:${hfCfg.color};">
        <span>${escapeHtml(hf.footer.left)}</span>
        <span class="c">${escapeHtml(hf.footer.center)}</span>
        <span class="r">${escapeHtml(hf.footer.right)}</span>
      </div>` : '';

    return `<section class="print-page ${borderClass}" style="background:${bg};color:${fg};padding:${m.top}mm ${m.right}mm ${m.bottom}mm ${m.left}mm;">
      <div class="frame"></div>
      ${headerHtml}
      <div class="p-body ${colsClass} ${dropClass}" style="font-family:${book.layout.defaultFont};font-size:${book.layout.defaultFontSizePt}pt;line-height:${book.layout.defaultLineHeight};">
        ${page.html || ''}
      </div>
      ${renderPageObjectsLayerHtml(page, { interactive: false })}
      ${footerHtml}
    </section>`;
  }).join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(book.metadata.title || 'SeOtes Book')}</title>
<style>
  @page { size: ${dims.widthMm}mm ${dims.heightMm}mm; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #fff; }
  .print-page {
    position: relative;
    width: ${dims.widthMm}mm;
    height: ${dims.heightMm}mm;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .print-page:last-child { page-break-after: auto; break-after: auto; }
  .frame { position: absolute; inset: 0; pointer-events: none; }
  .border-double .frame { border: 3px double rgba(124,58,237,0.4); margin: 4mm; }
  .border-ornate .frame { border: 1.5px solid rgba(245,158,11,0.6); box-shadow: inset 0 0 0 3px rgba(245,158,11,0.16); margin: 4mm; }
  .border-simple .frame { border: 1px solid rgba(107,98,117,0.4); margin: 4mm; }
  .p-header, .p-footer {
    display: flex; justify-content: space-between; align-items: center; gap: 8px;
    flex-shrink: 0; position: relative; z-index: 2;
  }
  .p-header span, .p-footer span { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-header .c, .p-footer .c { text-align: center; }
  .p-header .r, .p-footer .r { text-align: right; }
  .p-header.ruled { border-bottom: 0.5pt solid rgba(107,98,117,0.32); padding-bottom: 2mm; margin-bottom: 3mm; }
  .p-footer.ruled { border-top: 0.5pt solid rgba(107,98,117,0.32); padding-top: 2mm; margin-top: 3mm; }
  .p-body { flex: 1; min-height: 0; overflow: hidden; position: relative; z-index: 2; }
  .p-body.cols-2 { column-count: 2; column-gap: 6mm; column-rule: 0.5pt solid rgba(107,98,117,0.2); }
  .p-body.cols-3 { column-count: 3; column-gap: 5mm; column-rule: 0.5pt solid rgba(107,98,117,0.2); }
  .p-body p { margin: 0 0 0.7em; }
  .p-body h1, .p-body h2, .p-body h3 { margin: 0.3em 0 0.45em; line-height: 1.24; }
  .p-body .chapter-kicker { text-align: center; font-size: 8.5pt; letter-spacing: 0.24em; text-transform: uppercase; color: #7c3aed; font-family: "Segoe UI", sans-serif; font-weight: 700; margin-bottom: 4px; }
  .p-body .chapter-heading { text-align: center; font-size: 19pt; color: #2e1065; margin: 0 0 14px; }
  .p-body .pull-quote { margin: 12px 10px; padding: 8px 14px; border-left: 3px solid #7c3aed; font-style: italic; background: rgba(124,58,237,0.06); }
  .p-body .callout-box { margin: 10px 0; padding: 10px 12px; border: 1px solid rgba(124,58,237,0.28); background: rgba(124,58,237,0.06); border-radius: 6px; }
  .p-body .scene-divider { text-align: center; letter-spacing: 0.35em; color: #a855f7; margin: 14px 0; }
  .p-body.drop-cap > p:not(.chapter-kicker):not(.scene-divider):first-of-type::first-letter { float: left; font-size: 3em; line-height: 0.82; padding: 2px 6px 0 0; font-weight: 700; color: #6d28d9; }
  .p-body img { max-width: 100%; height: auto; display: block; margin: 6px auto; border-radius: 4px; }
  .p-body table { width: 100%; border-collapse: collapse; margin: 8px 0; }
  .p-body td, .p-body th { border: 1px solid rgba(107,98,117,0.35); padding: 4px 7px; }
</style>
</head>
<body>
${pagesHtml}
</body>
</html>`;

  return {
    html,
    widthIn: mmToIn(dims.widthMm),
    heightIn: mmToIn(dims.heightMm),
    landscape: isLandscape
  };
}

export function buildMarkdown(book) {
  const lines = [
    `# ${book.metadata.title || 'Untitled Book'}`,
    book.metadata.subtitle ? `*${book.metadata.subtitle}*` : '',
    book.metadata.author ? `**By ${book.metadata.author}**` : '',
    '',
    '---',
    ''
  ];
  const chMap = Object.fromEntries(book.chapters.map((c) => [c.id, c]));
  let lastCh = null;
  for (const p of book.pages) {
    if (p.kind === 'cover' || p.kind === 'backcover') continue;
    const ch = chMap[p.chapterId];
    if (ch && ch.id !== lastCh) {
      lines.push(`\n## ${ch.number ? `Chapter ${ch.number}: ` : ''}${ch.title}\n`);
      lastCh = ch.id;
    }
    const text = stripHtml(p.html);
    if (text) lines.push(text + '\n');
  }
  return lines.join('\n');
}

export function buildWordDocHTML(book) {
  const { html } = buildPrintableHTML(book);
  return html.replace('<html lang="en">', '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">');
}

// Standalone single-file Interactive 3D Flippable HTML Story Book with Narration + Chapter BGM!
export function buildStandaloneFlipbookHTML(book) {
  const dims = getPageDimensionsMm(book.layout);
  const ratio = dims.widthMm / dims.heightMm;
  const pageMeta = computePaginationInfo(book);
  const hfCfg = book.headerFooter;
  const chMap = Object.fromEntries(book.chapters.map((c) => [c.id, c]));

  const serializedPages = book.pages.map((p, i) => {
    const meta = pageMeta[i];
    const hf = getEffectiveHeaderFooter(book, meta);
    const ch = chMap[p.chapterId] || {};
    const m = getPageMarginMm(book, meta);
    return {
      title: ch.title || '',
      chapterId: p.chapterId,
      chapterLabel: ch.number ? `Chapter ${ch.number}: ${ch.title}` : (ch.title || ''),
      displayNum: meta.displayNumber,
      bg: p.backgroundColor || book.layout.paperColor || '#fffdf8',
      fg: p.textColor || '#1f1629',
      cols: p.columns || 1,
      dropCap: !!p.dropCap,
      border: p.borderStyle || 'none',
      pad: `${Math.round(m.top * 0.75)}px ${Math.round(m.right * 0.75)}px ${Math.round(m.bottom * 0.75)}px ${Math.round(m.left * 0.75)}px`,
      header: hf.header,
      footer: hf.footer,
      html: p.html || '',
      objectsHtml: renderPageObjectsLayerHtml(p, { interactive: false }),
      plainText: (p.narration?.script && p.narration.script.trim()) || stripHtml(p.html),
      audioDataUrl: (p.narration?.mode === 'audio' && p.narration?.audioDataUrl) ? p.narration.audioDataUrl : '',
      bgm: ch.bgm || { type: 'preset', presetId: 'none', volume: 0.5 }
    };
  });

  const payload = JSON.stringify({
    title: book.metadata.title || 'Story Book',
    author: book.metadata.author || '',
    font: book.layout.defaultFont || 'Georgia, serif',
    fontSize: book.layout.defaultFontSizePt || 11,
    lineHeight: book.layout.defaultLineHeight || 1.6,
    hfFont: hfCfg.fontFamily || 'Georgia, serif',
    hfSize: hfCfg.fontSizePt || 9,
    hfColor: hfCfg.color || '#6b6275',
    hfRule: !!hfCfg.showRuleLine,
    ratio,
    pages: serializedPages,
    bgmMasterVolume: book.audioSettings?.bgmMasterVolume ?? 0.35,
    ttsRate: book.audioSettings?.ttsRate ?? 0.96,
    hlEnabled: book.audioSettings?.narrationHighlightEnabled !== false,
    hlColor: book.audioSettings?.narrationHighlightColor || '#fbcfe8',
    hlMode: book.audioSettings?.narrationHighlightMode || 'word'
  }).replace(/<\//g, '<\\/');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(book.metadata.title || 'SeOtes Interactive Story Book')}</title>
<style>
  * { box-sizing: border-box; }
  body {
    margin: 0; height: 100vh; overflow: hidden; display: flex; flex-direction: column;
    background: radial-gradient(circle at 50% 35%, #2e204b, #140f20 70%, #090611);
    color: #f4efff; font-family: "Segoe UI", system-ui, sans-serif;
  }
  header {
    height: 48px; padding: 0 18px; display: flex; align-items: center; justify-content: space-between;
    background: rgba(12,9,22,0.72); border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  header strong { font-size: 14px; }
  header small { color: #c4b5fd; display: block; font-size: 10.5px; }
  main {
    flex: 1; display: flex; align-items: center; justify-content: center; position: relative;
    perspective: 2200px; padding: 18px 60px; overflow: hidden;
  }
  .book {
    position: relative; display: flex; transform-style: preserve-3d;
    box-shadow: 0 28px 72px rgba(0,0,0,0.68); border-radius: 6px;
  }
  .spine {
    position: absolute; left: 50%; top: 0; bottom: 0; width: 32px; transform: translateX(-50%);
    background: linear-gradient(90deg, rgba(0,0,0,0.28), transparent 45%, rgba(0,0,0,0.4) 50%, transparent 55%, rgba(0,0,0,0.28));
    pointer-events: none; z-index: 10;
  }
  .slot { position: relative; overflow: hidden; display: flex; flex-direction: column; background: #fffdf8; color: #1f1629; }
  .slot.l { border-radius: 5px 0 0 5px; }
  .slot.r { border-radius: 0 5px 5px 0; }
  .slot.endpaper { background: linear-gradient(135deg, #251540, #160c29); }
  .frame { position: absolute; inset: 0; pointer-events: none; }
  .border-double .frame { border: 3px double rgba(124,58,237,0.38); margin: 8px; }
  .border-ornate .frame { border: 1.5px solid rgba(245,158,11,0.55); margin: 9px; }
  .border-simple .frame { border: 1px solid rgba(107,98,117,0.4); margin: 8px; }
  .hf { display: flex; justify-content: space-between; font-size: 9pt; flex-shrink: 0; gap: 6px; position: relative; z-index: 2; }
  .hf span { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hf .c { text-align: center; } .hf .r { text-align: right; }
  .hf.top.ruled { border-bottom: 1px solid rgba(107,98,117,0.26); padding-bottom: 3px; margin-bottom: 6px; }
  .hf.bot.ruled { border-top: 1px solid rgba(107,98,117,0.26); padding-top: 3px; margin-top: 6px; }
  .body { flex: 1; overflow: hidden; min-height: 0; position: relative; z-index: 2; }
  .body.cols-2 { column-count: 2; column-gap: 18px; }
  .body.cols-3 { column-count: 3; column-gap: 14px; }
  .body p { margin: 0 0 0.7em; }
  .body .chapter-kicker { text-align: center; font-size: 8pt; letter-spacing: 0.24em; text-transform: uppercase; color: #7c3aed; font-family: "Segoe UI", sans-serif; font-weight: 700; margin-bottom: 3px; }
  .body .chapter-heading { text-align: center; font-size: 16pt; color: #2e1065; margin: 0 0 10px; }
  .body .pull-quote { margin: 10px 8px; padding: 8px 12px; border-left: 3px solid #7c3aed; font-style: italic; background: rgba(124,58,237,0.06); }
  .body .callout-box { margin: 10px 0; padding: 9px 11px; border: 1px solid rgba(124,58,237,0.28); background: rgba(124,58,237,0.06); border-radius: 6px; }
  .body .scene-divider { text-align: center; letter-spacing: 0.35em; color: #a855f7; margin: 12px 0; }
  .body.drop-cap > p:not(.chapter-kicker):not(.scene-divider):first-of-type::first-letter { float: left; font-size: 2.8em; line-height: 0.82; padding: 2px 6px 0 0; font-weight: 700; color: #6d28d9; }
  .body img { max-width: 100%; height: auto; display: block; margin: 6px auto; border-radius: 5px; }
  .nav {
    position: absolute; top: 50%; transform: translateY(-50%); width: 42px; height: 70px; border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.16); background: rgba(14,10,24,0.65); color: #fff; font-size: 22px; cursor: pointer;
  }
  .nav:hover { background: rgba(124,58,237,0.75); } .nav:disabled { opacity: 0.25; }
  .prev { left: 16px; } .next { right: 16px; }
  footer {
    margin: 0 auto 14px; padding: 8px 16px; border-radius: 999px; background: rgba(15,11,26,0.88);
    border: 1px solid rgba(255,255,255,0.12); display: flex; align-items: center; gap: 12px; font-size: 12px;
  }
  footer button {
    border: 1px solid rgba(255,255,255,0.16); background: rgba(255,255,255,0.08); color: #fff;
    padding: 5px 11px; border-radius: 99px; cursor: pointer; font-size: 12px;
  }
  footer button.play { background: linear-gradient(135deg,#7c3aed,#ec4899); border: none; font-weight: 600; }
  mark.nhl { background: var(--nhl, #fbcfe8); color: var(--nhl-fg, #1f1629); border-radius: 4px; padding: 0 2px; box-shadow: 0 0 0 2px var(--nhl-glow, rgba(251,207,232,0.55)); }
  .flip-anim { animation: flipPop 0.45s cubic-bezier(0.32,0.08,0.22,1); }
  @keyframes flipPop {
    0% { transform: rotateY(-10deg) scale(0.985); opacity: 0.7; }
    100% { transform: rotateY(0deg) scale(1); opacity: 1; }
  }
</style>
</head>
<body>
<header>
  <div><strong id="bTitle"></strong><small id="bAuthor"></small></div>
  <div id="pageInd" style="font-size:12px;color:#fde68a;"></div>
</header>
<main>
  <button class="nav prev" id="btnPrev" title="Previous">‹</button>
  <div class="book" id="book"><div class="spine"></div></div>
  <button class="nav next" id="btnNext" title="Next">›</button>
</main>
<footer>
  <button class="play" id="btnNarrate">▶ Read Aloud</button>
  <input type="color" id="hlPick" title="Narration Highlight Color" style="width:28px;height:26px;border:1px solid rgba(255,255,255,0.22);border-radius:6px;background:transparent;cursor:pointer;">
  <button id="btnBgm">♪ BGM: On</button>
  <span id="bgmLabel" style="color:#c4b5fd;font-size:11px;"></span>
</footer>
<script>
const DATA = ${payload};
document.getElementById('bTitle').textContent = DATA.title;
document.getElementById('bAuthor').textContent = DATA.author ? 'by ' + DATA.author : 'Interactive Story Book';
let spreadIdx = 0; // 0 => cover alone on right; 1 => [1,2]; 2 => [3,4]...
const totalSpreads = 1 + Math.ceil((DATA.pages.length - 1) / 2);
let bgmMuted = false, ctx = null, masterGain = null, deck = null, narrating = false, curAudio = null;

function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    masterGain = ctx.createGain();
    masterGain.gain.value = bgmMuted ? 0 : DATA.bgmMasterVolume;
    masterGain.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(()=>{});
  return ctx;
}
function playBgmForPage(p) {
  const bgm = p?.bgm || { presetId: 'none' };
  const key = bgm.type === 'file' ? 'f:' + (bgm.name||'') : 'p:' + (bgm.presetId||'none');
  if (deck && deck.key === key) return;
  const c = ensureAudio();
  if (!c) return;
  if (deck) { deck.stop(); deck = null; }
  document.getElementById('bgmLabel').textContent = bgm.presetId !== 'none' || bgm.dataUrl ? ('♪ ' + (bgm.name || bgm.presetId)) : 'Silent';
  if ((bgm.type === 'file' && !bgm.dataUrl) || (bgm.type !== 'file' && (!bgm.presetId || bgm.presetId === 'none'))) return;
  const g = c.createGain(); g.gain.value = 0.001; g.connect(masterGain);
  if (bgm.type === 'file' && bgm.dataUrl) {
    const a = new Audio(bgm.dataUrl); a.loop = true;
    const src = c.createMediaElementSource(a); src.connect(g); a.play().catch(()=>{});
    g.gain.linearRampToValueAtTime(bgm.volume ?? 0.6, c.currentTime + 1.5);
    deck = { key, stop: () => { try { a.pause(); src.disconnect(); g.disconnect(); } catch{} } };
    return;
  }
  const oscs = [];
  const freqs = bgm.presetId === 'mystery' ? [110,130.8,164.8] : (bgm.presetId === 'forest' ? [174.6,220,261.6] : [130.8,196,246.9]);
  freqs.forEach(f => { const o = c.createOscillator(); o.type='sine'; o.frequency.value=f; const og=c.createGain(); og.gain.value=0.07; o.connect(og); og.connect(g); o.start(); oscs.push(o); });
  g.gain.linearRampToValueAtTime(bgm.volume ?? 0.6, c.currentTime + 1.5);
  deck = { key, stop: () => { oscs.forEach(o=>{try{o.stop();o.disconnect();}catch{}}); try{g.disconnect();}catch{} } };
}
let hlColor = localStorage.getItem('seotesExportHlColor') || DATA.hlColor || '#fbcfe8';
let hlTimer = null;
function applyHlColor(hex) {
  hlColor = hex;
  const h = hex.replace('#','');
  const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
  const fg = (0.299*r + 0.587*g + 0.114*b)/255 > 0.56 ? '#1f1629' : '#ffffff';
  document.documentElement.style.setProperty('--nhl', hex);
  document.documentElement.style.setProperty('--nhl-fg', fg);
  document.documentElement.style.setProperty('--nhl-glow', 'rgba('+r+','+g+','+b+',0.55)');
  const pk = document.getElementById('hlPick'); if (pk) pk.value = hex;
  try { localStorage.setItem('seotesExportHlColor', hex); } catch {}
}
applyHlColor(hlColor);
document.getElementById('hlPick').oninput = e => applyHlColor(e.target.value);

function clearHl() {
  document.querySelectorAll('#book mark.nhl').forEach(m => {
    const p = m.parentNode; if (!p) return;
    while (m.firstChild) p.insertBefore(m.firstChild, m);
    p.removeChild(m); p.normalize();
  });
}
function collectMap() {
  const parts = [], segs = []; let cur = 0;
  document.querySelectorAll('#book .body').forEach((el, idx) => {
    if (idx > 0 && parts.length) { parts.push(' '); cur++; }
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    let n; while ((n = w.nextNode())) {
      if (n.parentElement && n.parentElement.closest('svg,style,script')) continue;
      if (!n.nodeValue.length) continue;
      segs.push({ node: n, start: cur, end: cur + n.nodeValue.length });
      parts.push(n.nodeValue); cur += n.nodeValue.length;
    }
  });
  return { text: parts.join(''), segs };
}
function highlightWord(charIdx, charLen) {
  if (!DATA.hlEnabled) return;
  clearHl();
  const { text, segs } = collectMap();
  if (!text.length || charIdx < 0 || charIdx >= text.length) return;
  let s = charIdx, e = charLen > 0 ? Math.min(text.length, charIdx + charLen) : charIdx;
  if (!charLen) { while (s > 0 && /\S/.test(text[s-1])) s--; while (e < text.length && /\S/.test(text[e])) e++; }
  for (let i = segs.length - 1; i >= 0; i--) {
    const g = segs[i]; if (g.end <= s || g.start >= e) continue;
    let t = g.node; const ls = Math.max(0, s - g.start), le = Math.min(t.nodeValue.length, e - g.start);
    if (le <= ls) continue;
    if (le < t.nodeValue.length) t.splitText(le);
    if (ls > 0) t = t.splitText(ls);
    const m = document.createElement('mark'); m.className = 'nhl';
    t.parentNode.insertBefore(m, t); m.appendChild(t);
  }
}
function stopNarration() {
  if (hlTimer) { clearInterval(hlTimer); hlTimer = null; }
  clearHl();
  if (curAudio) { try{curAudio.pause();}catch{} curAudio = null; }
  if (window.speechSynthesis) try{window.speechSynthesis.cancel();}catch{}
  narrating = false;
  document.getElementById('btnNarrate').textContent = '▶ Read Aloud';
  if (masterGain && ctx) masterGain.gain.linearRampToValueAtTime(bgmMuted ? 0 : DATA.bgmMasterVolume, ctx.currentTime + 0.3);
}
function renderPage(p, cls) {
  if (!p) return '<div class="slot ' + cls + ' endpaper"></div>';
  const h = p.header ? '<div class="hf top ' + (DATA.hfRule?'ruled':'') + '" style="font-family:' + DATA.hfFont + ';font-size:' + DATA.hfSize + 'pt;color:' + DATA.hfColor + ';"><span>' + (p.header.left||'') + '</span><span class="c">' + (p.header.center||'') + '</span><span class="r">' + (p.header.right||'') + '</span></div>' : '';
  const f = p.footer ? '<div class="hf bot ' + (DATA.hfRule?'ruled':'') + '" style="font-family:' + DATA.hfFont + ';font-size:' + DATA.hfSize + 'pt;color:' + DATA.hfColor + ';"><span>' + (p.footer.left||'') + '</span><span class="c">' + (p.footer.center||'') + '</span><span class="r">' + (p.footer.right||'') + '</span></div>' : '';
  return '<div class="slot ' + cls + ' border-' + p.border + '" style="background:' + p.bg + ';color:' + p.fg + ';padding:' + p.pad + ';"><div class="frame"></div>' + h + '<div class="body ' + (p.cols>1?'cols-'+p.cols:'') + ' ' + (p.dropCap?'drop-cap':'') + '" style="font-family:' + DATA.font + ';font-size:' + (DATA.fontSize * 0.85) + 'pt;line-height:' + DATA.lineHeight + ';">' + p.html + '</div>' + (p.objectsHtml||'') + f + '</div>';
}
function render() {
  const vh = window.innerHeight - 140;
  const vw = window.innerWidth - 150;
  let ph = Math.min(vh, 620);
  let pw = Math.round(ph * DATA.ratio);
  if (pw * 2 > vw) { pw = Math.floor(vw / 2); ph = Math.round(pw / DATA.ratio); }
  const leftIdx = spreadIdx === 0 ? -1 : 1 + (spreadIdx - 1) * 2;
  const rightIdx = spreadIdx === 0 ? 0 : leftIdx + 1;
  const leftP = leftIdx >= 0 ? DATA.pages[leftIdx] : null;
  const rightP = rightIdx < DATA.pages.length ? DATA.pages[rightIdx] : null;
  const el = document.getElementById('book');
  el.innerHTML = renderPage(leftP, 'l') + renderPage(rightP, 'r') + '<div class="spine"></div>';
  el.querySelectorAll('.slot').forEach(s => { s.style.width = pw + 'px'; s.style.height = ph + 'px'; });
  el.classList.remove('flip-anim'); void el.offsetWidth; el.classList.add('flip-anim');
  document.getElementById('pageInd').textContent = (spreadIdx === 0 ? 'Cover' : ('Spread ' + spreadIdx + ' / ' + (totalSpreads-1)));
  document.getElementById('btnPrev').disabled = spreadIdx <= 0;
  document.getElementById('btnNext').disabled = spreadIdx >= totalSpreads - 1;
  playBgmForPage(leftP || rightP);
}
document.getElementById('btnPrev').onclick = () => { if (spreadIdx>0){ stopNarration(); spreadIdx--; render(); } };
document.getElementById('btnNext').onclick = () => { if (spreadIdx<totalSpreads-1){ stopNarration(); spreadIdx++; render(); } };
document.getElementById('btnBgm').onclick = () => {
  bgmMuted = !bgmMuted;
  ensureAudio();
  if (masterGain && ctx) masterGain.gain.linearRampToValueAtTime(bgmMuted ? 0 : DATA.bgmMasterVolume, ctx.currentTime + 0.2);
  document.getElementById('btnBgm').textContent = bgmMuted ? '♪ BGM: Off' : '♪ BGM: On';
};
document.getElementById('btnNarrate').onclick = () => {
  if (narrating) { stopNarration(); return; }
  const leftIdx = spreadIdx === 0 ? -1 : 1 + (spreadIdx - 1) * 2;
  const rightIdx = spreadIdx === 0 ? 0 : leftIdx + 1;
  const p = DATA.pages[leftIdx] || DATA.pages[rightIdx];
  const { text: domTxt } = collectMap();
  const txt = domTxt.trim() ? domTxt : [DATA.pages[leftIdx]?.plainText, DATA.pages[rightIdx]?.plainText].filter(Boolean).join(' ');
  if (!txt && !p?.audioDataUrl) return;
  narrating = true;
  document.getElementById('btnNarrate').textContent = '■ Stop';
  ensureAudio();
  if (masterGain && ctx) masterGain.gain.linearRampToValueAtTime(bgmMuted ? 0 : DATA.bgmMasterVolume * 0.25, ctx.currentTime + 0.2);
  if (p?.audioDataUrl) {
    curAudio = new Audio(p.audioDataUrl);
    curAudio.ontimeupdate = () => { if (curAudio.duration) highlightWord(Math.floor((curAudio.currentTime / curAudio.duration) * txt.length), 0); };
    curAudio.onended = stopNarration;
    curAudio.play().catch(stopNarration);
  } else if (window.speechSynthesis) {
    const words = []; const re = /\S+/g; let m; while ((m = re.exec(txt))) words.push({ s: m.index, l: m[0].length });
    let gotB = false, wi = 0;
    if (words.length) {
      highlightWord(words[0].s, words[0].l);
      hlTimer = setInterval(() => {
        if (gotB) { clearInterval(hlTimer); hlTimer = null; return; }
        wi++; if (wi < words.length) highlightWord(words[wi].s, words[wi].l);
      }, Math.max(150, Math.round(375 / (DATA.ttsRate || 1))));
    }
    const u = new SpeechSynthesisUtterance(txt); u.rate = DATA.ttsRate;
    u.onboundary = e => { gotB = true; if (typeof e.charIndex === 'number') highlightWord(e.charIndex, e.charLength || 0); };
    u.onend = stopNarration;
    window.speechSynthesis.speak(u);
  }
};
window.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') document.getElementById('btnNext').click();
  if (e.key === 'ArrowLeft') document.getElementById('btnPrev').click();
});
window.addEventListener('resize', render);
render();
</script>
</body>
</html>`;
}
