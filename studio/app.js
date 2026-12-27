import { icon } from './icons.js';
import { AudioEngine } from './audio-engine.js';
import { BookViewer } from './book-viewer.js';
import {
  HIGHLIGHT_SWATCHES,
  DEFAULT_HIGHLIGHT_COLOR,
  NarrationHighlighter,
  applyHighlightThemeVars,
  loadHighlightPrefs,
  saveHighlightPrefs
} from './narrate-highlight.js';
import {
  PAGE_SIZES,
  FONT_CHOICES,
  BGM_PRESETS,
  uid,
  getPageDimensionsMm,
  mmToPx,
  computePaginationInfo,
  getEffectiveHeaderFooter,
  getBookStats,
  createBlankBook,
  escapeHtml,
  stripHtml,
  saveAutosave,
  loadAutosave,
  getLegacySeotesNotes
} from './state.js';
import {
  buildPrintableHTML,
  buildMarkdown,
  buildWordDocHTML,
  buildStandaloneFlipbookHTML
} from './exporter.js';
import {
  IMAGE_FRAMES,
  IMAGE_FILTERS,
  SHAPES,
  CLIPART,
  CLIPART_CATEGORIES,
  VECTOR_ICONS,
  ICON_CATEGORIES,
  WORD_ART_STYLES,
  renderShapeSvg,
  renderVectorIconSvg,
  renderWordArtSvg
} from './creative-assets.js';
import {
  renderPageObjectsLayerHtml,
  bindInteractiveObjects
} from './objects.js';

const desktop = window.seotesDesktop || null;
const audio = new AudioEngine();

const state = {
  book: null,
  mode: 'editor', // editor | viewer | audio
  ribbonTab: 'home',
  leftTab: 'pages',
  rightTab: 'page',
  activePageIndex: 0,
  zoom: 0.9,
  theme: localStorage.getItem('seotesTheme') || 'dark',
  dirty: false,
  fileName: '',
  history: [],
  future: [],
  autosaveTimer: null,
  recordingPageId: null,
  pendingAudioCallback: null,
  pendingImageCallback: null,
  lastFocusedHfInput: null,
  dragPageIndex: null,
  selectedObjId: null
};

let viewer = null;
let editorHighlighter = null;

function applyUserHighlightPrefs(as) {
  if (!as) return;
  const prefs = loadHighlightPrefs();
  if (!as.narrationHighlightColor) as.narrationHighlightColor = prefs.color;
  if (typeof as.narrationHighlightEnabled !== 'boolean') as.narrationHighlightEnabled = prefs.enabled;
  if (!as.narrationHighlightMode) as.narrationHighlightMode = prefs.mode;
  applyHighlightThemeVars(as.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR);
}

function setHighlightPref(patch) {
  const as = state.book.audioSettings;
  if (typeof patch.enabled === 'boolean') as.narrationHighlightEnabled = patch.enabled;
  if (patch.color) as.narrationHighlightColor = patch.color;
  if (patch.mode) as.narrationHighlightMode = patch.mode;
  applyHighlightThemeVars(as.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR);
  saveHighlightPrefs({
    color: as.narrationHighlightColor,
    enabled: as.narrationHighlightEnabled,
    mode: as.narrationHighlightMode
  });
  markDirty(false);
  if (as.narrationHighlightEnabled === false) editorHighlighter?.clear();
}

function previewEditorPageNarration() {
  const p = activePage();
  const bodyEl = document.querySelector(`.book-page[data-idx="${state.activePageIndex}"] .page-body`);
  editorHighlighter?.clear();
  editorHighlighter = bodyEl ? new NarrationHighlighter([bodyEl]) : null;
  applyUserHighlightPrefs(state.book.audioSettings);
  const domText = editorHighlighter ? editorHighlighter.getText() : '';
  audio.applySettings(state.book.audioSettings);
  audio.speakPage(p, domText.trim() ? domText : stripHtml(p.html), state.book.audioSettings, () => {
    editorHighlighter?.clear();
  });
}

// ===== HELPERS =====
const $ = (sel) => document.querySelector(sel);

function toast(msg, kind = 'info') {
  const stack = $('#toastStack');
  while (stack.children.length >= 2) stack.firstElementChild.remove();
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.25s'; setTimeout(() => el.remove(), 260); }, 2600);
}

function updateTitleAndBadge() {
  const title = state.book?.metadata?.title || 'Untitled Book';
  const sub = state.fileName ? `${title} — ${state.fileName}` : title;
  $('#topBookSubtitle').textContent = sub;
  const badge = $('#saveBadge');
  badge.textContent = state.dirty ? 'Unsaved*' : 'Saved';
  badge.classList.toggle('dirty', state.dirty);
  const winTitle = `${state.dirty ? '● ' : ''}${title} — SeOtes Studio`;
  document.title = winTitle;
  desktop?.setDirty?.(state.dirty, winTitle);
}

function snapshotHistory() {
  try {
    const snap = JSON.stringify(state.book);
    if (state.history[state.history.length - 1] === snap) return;
    state.history.push(snap);
    if (state.history.length > 40) state.history.shift();
    state.future = [];
  } catch {}
}

function markDirty(pushHistory = false) {
  if (pushHistory) snapshotHistory();
  state.dirty = true;
  state.book.updatedAt = new Date().toISOString();
  updateTitleAndBadge();
  updateStatusBar();
  clearTimeout(state.autosaveTimer);
  state.autosaveTimer = setTimeout(() => saveAutosave(state.book), 700);
}

function undo() {
  if (!state.history.length) return toast('Nothing to undo', 'info');
  state.future.push(JSON.stringify(state.book));
  state.book = JSON.parse(state.history.pop());
  clampActivePage();
  renderAll();
  toast('Undid last change', 'info');
}

function redo() {
  if (!state.future.length) return toast('Nothing to redo', 'info');
  state.history.push(JSON.stringify(state.book));
  state.book = JSON.parse(state.future.pop());
  clampActivePage();
  renderAll();
  toast('Redid change', 'info');
}

function clampActivePage() {
  state.activePageIndex = Math.max(0, Math.min(state.book.pages.length - 1, state.activePageIndex));
}

function activePage() {
  clampActivePage();
  return state.book.pages[state.activePageIndex];
}

function activeChapter() {
  const p = activePage();
  return state.book.chapters.find((c) => c.id === p?.chapterId) || state.book.chapters[0];
}

function activeSection() {
  const p = activePage();
  return state.book.sections.find((s) => s.id === p?.sectionId) || state.book.sections[0];
}

function setTheme(theme) {
  state.theme = theme;
  document.body.classList.remove('theme-dark', 'theme-light', 'theme-sepia');
  document.body.classList.add(`theme-${theme}`);
  localStorage.setItem('seotesTheme', theme);
  const btn = $('#btnTheme');
  btn.innerHTML = theme === 'light' ? icon('moon') : icon('sun');
}

function cycleTheme() {
  const order = ['dark', 'light', 'sepia'];
  const next = order[(order.indexOf(state.theme) + 1) % order.length];
  setTheme(next);
  toast(`Theme: ${next[0].toUpperCase() + next.slice(1)}`, 'info');
}

// ===== FILE PICKERS (Electron native + Browser fallback) =====
async function pickImageFile() {
  if (desktop?.pickImage) {
    const res = await desktop.pickImage();
    if (res?.canceled) return null;
    if (!res?.ok) { toast(res?.error || 'Could not load image', 'err'); return null; }
    return { name: res.name, dataUrl: res.dataUrl };
  }
  return new Promise((resolve) => {
    const input = $('#filePickImage');
    input.value = '';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve({ name: f.name, dataUrl: r.result });
      r.readAsDataURL(f);
    };
    input.click();
  });
}

async function pickAudioFile(title = 'Import Audio File') {
  if (desktop?.pickAudio) {
    const res = await desktop.pickAudio(title);
    if (res?.canceled) return null;
    if (!res?.ok) { toast(res?.error || 'Could not load audio', 'err'); return null; }
    return { name: res.name, dataUrl: res.dataUrl };
  }
  return new Promise((resolve) => {
    const input = $('#filePickAudio');
    input.value = '';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      if (f.size > 40 * 1024 * 1024) {
        toast('Audio file exceeds 40 MB limit.', 'err');
        return resolve(null);
      }
      const r = new FileReader();
      r.onload = () => resolve({ name: f.name, dataUrl: r.result });
      r.readAsDataURL(f);
    };
    input.click();
  });
}

function downloadBlob(content, filename, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ===== PROJECT OPEN / SAVE / NEW =====
function safeFileSlug(title) {
  return (title || 'MyBook').replace(/[^a-z0-9\-_ ]+/gi, '').trim().replace(/\s+/g, '_') || 'MyBook';
}

async function saveProject(forceDialog = false) {
  editorHighlighter?.clear();
  const json = JSON.stringify(state.book, null, 2);
  const suggestedName = `${safeFileSlug(state.book.metadata.title)}.seotes`;
  if (desktop?.saveProject) {
    const res = await desktop.saveProject({ json, suggestedName, forceDialog });
    if (res?.canceled) return false;
    if (!res?.ok) { toast(res?.error || 'Save failed', 'err'); return false; }
    state.dirty = false;
    state.fileName = res.fileName;
    updateTitleAndBadge();
    await saveAutosave(state.book);
    toast(`Saved ${res.fileName}`, 'ok');
    return true;
  }
  downloadBlob(json, suggestedName, 'application/json');
  state.dirty = false;
  state.fileName = suggestedName;
  updateTitleAndBadge();
  await saveAutosave(state.book);
  toast(`Downloaded ${suggestedName}`, 'ok');
  return true;
}

async function openProject(explicitPath = null) {
  if (desktop?.openProject) {
    const res = await desktop.openProject(explicitPath);
    if (res?.canceled) return;
    if (!res?.ok) { toast(res?.error || 'Failed to open file', 'err'); return; }
    try {
      const parsed = JSON.parse(res.content);
      if (!Array.isArray(parsed.pages)) throw new Error('Invalid .seotes project file');
      state.book = parsed;
      state.fileName = res.fileName;
      state.dirty = false;
      state.activePageIndex = 0;
      state.history = [];
      state.future = [];
      await saveAutosave(state.book);
      renderAll();
      toast(`Opened ${res.fileName}`, 'ok');
    } catch (err) {
      toast(String(err.message || err), 'err');
    }
    return;
  }
  const input = $('#fileOpenProject');
  input.value = '';
  input.onchange = () => {
    const f = input.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = async () => {
      try {
        const parsed = JSON.parse(r.result);
        if (!Array.isArray(parsed.pages)) throw new Error('Invalid .seotes project');
        state.book = parsed;
        state.fileName = f.name;
        state.dirty = false;
        state.activePageIndex = 0;
        await saveAutosave(state.book);
        renderAll();
        toast(`Opened ${f.name}`, 'ok');
      } catch (err) {
        toast(String(err.message || err), 'err');
      }
    };
    r.readAsText(f);
  };
  input.click();
}

function openNewProjectModal() {
  openModal('New Book Project', `
    <div class="prop-field" style="margin-bottom:10px;">
      <label>Book Title</label>
      <input type="text" id="newBookTitle" value="Untitled Story Book" placeholder="Enter your book title">
    </div>
    <div class="prop-field" style="margin-bottom:10px;">
      <label>Author Name</label>
      <input type="text" id="newBookAuthor" value="${escapeHtml(state.book?.metadata?.author || '')}" placeholder="Author name">
    </div>
    <div class="prop-grid-2">
      <div class="prop-field">
        <label>Page Size</label>
        <select id="newBookSize">${Object.entries(PAGE_SIZES).map(([k, v]) => `<option value="${k}" ${k === 'a5' ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
      </div>
      <div class="prop-field">
        <label>Orientation</label>
        <select id="newBookOrient"><option value="portrait">Portrait</option><option value="landscape">Landscape</option></select>
      </div>
    </div>
    <p class="muted" style="margin-top:8px;">Tip: Creating a new project keeps your current file untouched on disk until saved.</p>
  `, [
    { label: 'Cancel', cls: 'btn-secondary', onClick: closeModal },
    {
      label: 'Create Book', cls: 'btn-primary', onClick: async () => {
        const title = $('#newBookTitle').value.trim() || 'Untitled Book';
        const author = $('#newBookAuthor').value.trim();
        const size = $('#newBookSize').value;
        const orient = $('#newBookOrient').value;
        state.book = createBlankBook(title, author);
        state.book.layout.pageSize = size;
        state.book.layout.orientation = orient;
        state.fileName = '';
        state.dirty = false;
        state.activePageIndex = 0;
        state.history = [];
        state.future = [];
        await desktop?.newProject?.();
        await saveAutosave(state.book);
        closeModal();
        setMode('editor');
        renderAll();
        toast(`Created "${title}"`, 'ok');
      }
    }
  ]);
}

// ===== EXPORTS =====
async function exportPDF() {
  const { html, widthIn, heightIn, landscape } = buildPrintableHTML(state.book);
  const name = `${safeFileSlug(state.book.metadata.title)}.pdf`;
  if (desktop?.exportPDF) {
    toast('Generating print-ready PDF…', 'info');
    const res = await desktop.exportPDF({ html, defaultName: name, widthIn, heightIn, landscape });
    if (res?.canceled) return;
    if (!res?.ok) return toast(res?.error || 'PDF export failed', 'err');
    toast(`Exported ${res.fileName}`, 'ok');
    return;
  }
  const win = window.open('', '_blank');
  if (!win) return toast('Pop-up blocked — allow pop-ups to print PDF.', 'err');
  win.document.write(html);
  win.document.close();
  setTimeout(() => win.print(), 450);
}

async function exportStandaloneHTML() {
  const html = buildStandaloneFlipbookHTML(state.book);
  const name = `${safeFileSlug(state.book.metadata.title)}_Flipbook.html`;
  if (desktop?.exportFile) {
    const res = await desktop.exportFile({
      defaultName: name,
      filters: [{ name: 'HTML Flipbook (*.html)', extensions: ['html'] }],
      content: html
    });
    if (res?.canceled) return;
    if (!res?.ok) return toast(res?.error || 'Export failed', 'err');
    toast(`Exported ${res.fileName}`, 'ok');
    return;
  }
  downloadBlob(html, name, 'text/html;charset=utf-8');
  toast(`Downloaded ${name}`, 'ok');
}

async function exportWordDoc() {
  const html = buildWordDocHTML(state.book);
  const name = `${safeFileSlug(state.book.metadata.title)}.doc`;
  if (desktop?.exportFile) {
    const res = await desktop.exportFile({
      defaultName: name,
      filters: [{ name: 'Word Document (*.doc)', extensions: ['doc'] }],
      content: html
    });
    if (res?.ok) toast(`Exported ${res.fileName}`, 'ok');
    return;
  }
  downloadBlob(html, name, 'application/msword');
  toast(`Downloaded ${name}`, 'ok');
}

async function exportMarkdown() {
  const md = buildMarkdown(state.book);
  const name = `${safeFileSlug(state.book.metadata.title)}.md`;
  if (desktop?.exportFile) {
    const res = await desktop.exportFile({
      defaultName: name,
      filters: [{ name: 'Markdown (*.md)', extensions: ['md'] }],
      content: md
    });
    if (res?.ok) toast(`Exported ${res.fileName}`, 'ok');
    return;
  }
  downloadBlob(md, name, 'text/markdown;charset=utf-8');
  toast(`Downloaded ${name}`, 'ok');
}

function openExportModal() {
  const stats = getBookStats(state.book);
  openModal('Export & Publish Book', `
    <p class="muted" style="margin-top:0;">${escapeHtml(state.book.metadata.title)} · ${stats.pages} pages · ${stats.chapters} chapters · ${stats.words.toLocaleString()} words</p>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;">
      <button class="chapter-audio-card" id="expPdf" style="cursor:pointer;text-align:left;color:var(--text);">
        <strong>${icon('printer')} Print-Ready PDF</strong>
        <span class="muted">Exact page sizes, margins, headers/footers, section numbering &amp; backgrounds.</span>
      </button>
      <button class="chapter-audio-card" id="expFlipHtml" style="cursor:pointer;text-align:left;color:var(--text);">
        <strong>${icon('bookOpen')} Standalone Flipbook (.html)</strong>
        <span class="muted">Single shareable file with page flipping, narration TTS &amp; chapter BGM.</span>
      </button>
      <button class="chapter-audio-card" id="expDoc" style="cursor:pointer;text-align:left;color:var(--text);">
        <strong>${icon('notes')} Word Document (.doc)</strong>
        <span class="muted">Open &amp; edit your formatted manuscript in Microsoft Word.</span>
      </button>
      <button class="chapter-audio-card" id="expMd" style="cursor:pointer;text-align:left;color:var(--text);">
        <strong>${icon('download')} Markdown (.md)</strong>
        <span class="muted">Clean plain-text chapters for Git, web publishing, or backups.</span>
      </button>
    </div>
  `, [{ label: 'Close', cls: 'btn-secondary', onClick: closeModal }]);

  $('#expPdf').onclick = () => { closeModal(); exportPDF(); };
  $('#expFlipHtml').onclick = () => { closeModal(); exportStandaloneHTML(); };
  $('#expDoc').onclick = () => { closeModal(); exportWordDoc(); };
  $('#expMd').onclick = () => { closeModal(); exportMarkdown(); };
}

// ===== MODAL SYSTEM =====
function openModal(title, bodyHtml, buttons = [], wide = false) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHtml;
  $('#modalBox').classList.toggle('wide', wide);
  const foot = $('#modalFoot');
  foot.innerHTML = '';
  buttons.forEach((b) => {
    const btn = document.createElement('button');
    btn.className = b.cls || 'btn-secondary';
    btn.textContent = b.label;
    btn.onclick = b.onClick || closeModal;
    foot.appendChild(btn);
  });
  $('#modalBackdrop').classList.add('open');
}

function closeModal() {
  $('#modalBackdrop').classList.remove('open');
}

// ===== MODES =====
function setMode(mode) {
  state.mode = mode;
  document.querySelectorAll('.mode-tab').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  $('#ribbonWrap').style.display = mode === 'editor' ? '' : 'none';
  $('#editorWorkspace').style.display = mode === 'editor' ? 'flex' : 'none';
  $('#viewerOverlay').classList.toggle('active', mode === 'viewer');
  $('#audioStudio').classList.toggle('active', mode === 'audio');

  if (mode === 'viewer') {
    if (!viewer) {
      viewer = new BookViewer($('#viewerOverlay'), {
        getBook: () => state.book,
        audio,
        toast,
        onHighlightChange: () => { markDirty(false); },
        onClose: () => setMode('editor')
      });
    }
    viewer.open(state.activePageIndex);
  } else {
    viewer?.close();
    if (mode === 'audio') {
      renderAudioStudio();
    } else {
      renderCanvas();
      renderLeftPanel();
      renderRightPanel();
    }
  }
}

// ===== RICH TEXT COMMANDS =====
function execFormat(cmd, value = null) {
  const activeBody = document.querySelector(`.book-page[data-idx="${state.activePageIndex}"] .page-body`);
  if (activeBody && document.activeElement !== activeBody && !activeBody.contains(document.activeElement)) {
    activeBody.focus();
  }
  try {
    document.execCommand(cmd, false, value);
    if (activeBody) {
      state.book.pages[state.activePageIndex].html = activeBody.innerHTML;
      markDirty(false);
    }
  } catch {}
}

function insertHtmlAtCursor(html) {
  const activeBody = document.querySelector(`.book-page[data-idx="${state.activePageIndex}"] .page-body`);
  if (!activeBody) return;
  if (!activeBody.contains(document.activeElement)) activeBody.focus();
  document.execCommand('insertHTML', false, html);
  state.book.pages[state.activePageIndex].html = activeBody.innerHTML;
  markDirty(true);
}

// ===== FLOATING PAGE OBJECTS (Image, Shape, Text Box, Clipart, Icon, Word Art) =====
function ensurePageObjects(page) {
  if (!Array.isArray(page.objects)) page.objects = [];
  return page.objects;
}

function getSelectedObj() {
  if (!state.selectedObjId) return null;
  return ensurePageObjects(activePage()).find((o) => o.id === state.selectedObjId) || null;
}

function nextObjZ(page) {
  const objs = ensurePageObjects(page);
  return objs.reduce((mx, o) => Math.max(mx, Number(o.z) || 0), 0) + 1;
}

function addPageObject(spec) {
  const p = activePage();
  const objs = ensurePageObjects(p);
  snapshotHistory();
  const obj = {
    id: uid('obj'),
    x: 24,
    y: 28,
    w: 36,
    h: 22,
    rotation: 0,
    opacity: 1,
    z: nextObjZ(p),
    locked: false,
    ...spec
  };
  objs.push(obj);
  state.selectedObjId = obj.id;
  state.rightTab = 'object';
  $('#sidebarRight').classList.remove('collapsed');
  markDirty(false);
  renderCanvas();
  renderLeftPanel();
  renderRightPanel();
  return obj;
}

function duplicateSelectedObj() {
  const src = getSelectedObj();
  if (!src) return;
  snapshotHistory();
  const p = activePage();
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = uid('obj');
  copy.x = Math.min(82, (Number(src.x) || 20) + 4);
  copy.y = Math.min(82, (Number(src.y) || 20) + 4);
  copy.z = nextObjZ(p);
  copy.locked = false;
  ensurePageObjects(p).push(copy);
  state.selectedObjId = copy.id;
  markDirty(false);
  renderCanvas();
  renderRightPanel();
  toast('Duplicated element', 'ok');
}

function deleteSelectedObj() {
  const p = activePage();
  if (!state.selectedObjId) return;
  const idx = ensurePageObjects(p).findIndex((o) => o.id === state.selectedObjId);
  if (idx < 0) return;
  snapshotHistory();
  p.objects.splice(idx, 1);
  state.selectedObjId = null;
  markDirty(false);
  renderCanvas();
  renderLeftPanel();
  renderRightPanel();
  toast('Removed element', 'info');
}

function reorderSelectedObj(dir) {
  const p = activePage();
  const objs = ensurePageObjects(p);
  const sel = getSelectedObj();
  if (!sel || objs.length < 2) return;
  snapshotHistory();
  const sorted = [...objs].sort((a, b) => (a.z ?? 1) - (b.z ?? 1));
  const i = sorted.findIndex((o) => o.id === sel.id);
  if (dir === 'front') {
    sorted.splice(i, 1);
    sorted.push(sel);
  } else if (dir === 'back') {
    sorted.splice(i, 1);
    sorted.unshift(sel);
  } else if (dir === 'up' && i < sorted.length - 1) {
    [sorted[i], sorted[i + 1]] = [sorted[i + 1], sorted[i]];
  } else if (dir === 'down' && i > 0) {
    [sorted[i], sorted[i - 1]] = [sorted[i - 1], sorted[i]];
  }
  sorted.forEach((o, k) => { o.z = k + 1; });
  markDirty(false);
  renderCanvas();
  renderRightPanel();
}

function openObjectTextEditor(pageIdx, objId) {
  const p = state.book.pages[pageIdx];
  const obj = p?.objects?.find((o) => o.id === objId);
  if (!obj) return;
  if (obj.type !== 'textbox' && obj.type !== 'shape' && obj.type !== 'wordart') {
    state.selectedObjId = objId;
    state.rightTab = 'object';
    $('#sidebarRight').classList.remove('collapsed');
    renderRightPanel();
    return;
  }
  openModal(`Edit ${obj.type === 'wordart' ? 'Word Art' : (obj.type === 'shape' ? 'Shape Label' : 'Text Box')}`, `
    <div class="prop-field">
      <label>Text Content</label>
      <textarea id="quickObjTxt" rows="${obj.type === 'textbox' ? 6 : 3}" style="width:100%;padding:8px;border-radius:6px;border:1px solid var(--border);background:var(--bg-input);color:var(--text);font-family:inherit;">${escapeHtml(obj.text || '')}</textarea>
    </div>
  `, [
    { label: 'Cancel', cls: 'btn-secondary', onClick: closeModal },
    {
      label: 'Apply', cls: 'btn-primary', onClick: () => {
        snapshotHistory();
        obj.text = $('#quickObjTxt').value;
        markDirty(false);
        closeModal();
        renderCanvas();
        renderRightPanel();
      }
    }
  ]);
  setTimeout(() => $('#quickObjTxt')?.focus(), 40);
}

// ===== CREATIVE GALLERY MODALS =====
function openShapesGallery() {
  openModal('Insert Shape', `
    <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px;flex-wrap:wrap;">
      <label class="r-label" style="display:flex;align-items:center;gap:6px;">Fill <input type="color" id="shFill" value="#f5d0fe" class="r-color"></label>
      <label class="r-label" style="display:flex;align-items:center;gap:6px;">Border <input type="color" id="shStroke" value="#7c3aed" class="r-color"></label>
      <label class="r-label" style="display:flex;align-items:center;gap:6px;">Width <input type="number" id="shSw" value="4" min="0" max="16" class="r-input" style="width:58px;"></label>
    </div>
    <div class="asset-grid" id="shapesGrid"></div>
  `, [{ label: 'Close', cls: 'btn-secondary', onClick: closeModal }], true);

  const paint = () => {
    const fill = $('#shFill').value;
    const stroke = $('#shStroke').value;
    const sw = Number($('#shSw').value) || 0;
    const grid = $('#shapesGrid');
    grid.innerHTML = SHAPES.map((s) => `
      <button type="button" class="asset-tile" data-sh-id="${s.id}">
        <div class="preview-box">${renderShapeSvg(s.id, fill, stroke, sw)}</div>
        <span>${s.name}</span>
      </button>`).join('');
    grid.querySelectorAll('[data-sh-id]').forEach((btn) => {
      btn.onclick = () => {
        const sid = btn.dataset.shId;
        const isWide = sid === 'banner' || sid === 'pill' || sid === 'arrowRight' || sid === 'cloud';
        addPageObject({
          type: 'shape',
          name: SHAPES.find((x) => x.id === sid)?.name || 'Shape',
          shapeId: sid,
          fill,
          stroke,
          strokeWidth: sw,
          text: sid === 'banner' ? 'Chapter Title' : (sid === 'speech' ? 'Hello!' : ''),
          textColor: '#2e1065',
          fontSize: 11,
          shadow: true,
          x: 26,
          y: 30,
          w: isWide ? 48 : 30,
          h: isWide ? 16 : 20
        });
        closeModal();
        toast('Shape added — drag, resize, or double-click to add text!', 'ok');
      };
    });
  };
  $('#shFill').oninput = paint;
  $('#shStroke').oninput = paint;
  $('#shSw').oninput = paint;
  paint();
}

function openClipartGallery() {
  let cat = 'All';
  openModal('Storybook Clipart Gallery', `
    <div class="gallery-cats" id="clipCats">
      ${CLIPART_CATEGORIES.map((c) => `<button type="button" class="gallery-cat-btn ${c === 'All' ? 'active' : ''}" data-cc="${c}">${c}</button>`).join('')}
    </div>
    <div class="asset-grid" id="clipGrid"></div>
  `, [{ label: 'Close', cls: 'btn-secondary', onClick: closeModal }], true);

  const paint = () => {
    const items = cat === 'All' ? CLIPART : CLIPART.filter((c) => c.cat === cat);
    const grid = $('#clipGrid');
    grid.innerHTML = items.map((c) => `
      <button type="button" class="asset-tile" data-cl-id="${c.id}">
        <div class="preview-box">${c.svg}</div>
        <span>${c.name}</span>
      </button>`).join('');
    grid.querySelectorAll('[data-cl-id]').forEach((btn) => {
      btn.onclick = () => {
        const item = CLIPART.find((x) => x.id === btn.dataset.clId);
        addPageObject({
          type: 'clipart',
          name: item?.name || 'Clipart',
          clipartId: btn.dataset.clId,
          flipX: false,
          shadow: true,
          x: 32,
          y: 30,
          w: 32,
          h: 24
        });
        closeModal();
        toast(`Added ${item?.name || 'clipart'}!`, 'ok');
      };
    });
  };
  $('#clipCats').querySelectorAll('[data-cc]').forEach((b) => {
    b.onclick = () => {
      cat = b.dataset.cc;
      $('#clipCats').querySelectorAll('[data-cc]').forEach((x) => x.classList.toggle('active', x.dataset.cc === cat));
      paint();
    };
  });
  paint();
}

function openIconsGallery() {
  let cat = 'All';
  let query = '';
  openModal('Vector Icons & Badges', `
    <div style="display:flex;gap:10px;align-items:center;margin-bottom:10px;flex-wrap:wrap;">
      <input type="text" id="icSearch" placeholder="Search icons…" class="r-input" style="flex:1;min-width:150px;">
      <label class="r-label" style="display:flex;align-items:center;gap:5px;">Color <input type="color" id="icColor" value="#6d28d9" class="r-color"></label>
      <select id="icBadge" class="r-select">
        <option value="none">No Badge</option>
        <option value="circle" selected>Circle Badge</option>
        <option value="rounded">Rounded Square</option>
      </select>
      <input type="color" id="icBadgeFill" value="#f3e8ff" class="r-color" title="Badge Background">
    </div>
    <div class="gallery-cats" id="icCats">
      ${ICON_CATEGORIES.map((c) => `<button type="button" class="gallery-cat-btn ${c === 'All' ? 'active' : ''}" data-ic="${c}">${c}</button>`).join('')}
    </div>
    <div class="asset-grid icons" id="icGrid"></div>
  `, [{ label: 'Close', cls: 'btn-secondary', onClick: closeModal }], true);

  const paint = () => {
    const color = $('#icColor').value;
    const badge = $('#icBadge').value;
    const badgeFill = $('#icBadgeFill').value;
    const items = VECTOR_ICONS.filter((ic) =>
      (cat === 'All' || ic.cat === cat) &&
      (!query || ic.name.toLowerCase().includes(query))
    );
    const grid = $('#icGrid');
    grid.innerHTML = items.map((ic) => `
      <button type="button" class="asset-tile icon-tile" data-icon-id="${ic.id}">
        <div class="preview-box" style="${badge !== 'none' ? `background:${badgeFill};border-radius:${badge === 'circle' ? '50%' : '22%'};padding:7px;` : ''}">${renderVectorIconSvg(ic.id, color)}</div>
        <span>${ic.name}</span>
      </button>`).join('');
    grid.querySelectorAll('[data-icon-id]').forEach((btn) => {
      btn.onclick = () => {
        const ic = VECTOR_ICONS.find((x) => x.id === btn.dataset.iconId);
        addPageObject({
          type: 'icon',
          name: ic?.name || 'Icon',
          iconId: btn.dataset.iconId,
          color,
          badge,
          badgeFill,
          shadow: badge !== 'none',
          x: 40,
          y: 36,
          w: 16,
          h: 11.5
        });
        closeModal();
        toast(`Added ${ic?.name || 'icon'}!`, 'ok');
      };
    });
  };
  $('#icSearch').oninput = (e) => { query = e.target.value.trim().toLowerCase(); paint(); };
  $('#icColor').oninput = paint;
  $('#icBadge').onchange = paint;
  $('#icBadgeFill').oninput = paint;
  $('#icCats').querySelectorAll('[data-ic]').forEach((b) => {
    b.onclick = () => {
      cat = b.dataset.ic;
      $('#icCats').querySelectorAll('[data-ic]').forEach((x) => x.classList.toggle('active', x.dataset.ic === cat));
      paint();
    };
  });
  paint();
}

function openWordArtGallery() {
  openModal('Word Art Studio', `
    <div class="prop-field" style="margin-bottom:12px;">
      <label>Your Word Art Text</label>
      <input type="text" id="waTextInput" value="Once Upon a Time" placeholder="Type display heading or title…">
    </div>
    <div class="asset-grid wide" id="waGrid"></div>
  `, [{ label: 'Close', cls: 'btn-secondary', onClick: closeModal }], true);

  const paint = () => {
    const text = $('#waTextInput').value.trim() || 'Word Art';
    const grid = $('#waGrid');
    grid.innerHTML = WORD_ART_STYLES.map((st) => `
      <button type="button" class="asset-tile wide-tile" data-wa-id="${st.id}">
        <div class="preview-box">${renderWordArtSvg({ id: `prev-${st.id}`, wordArtStyle: st.id, text })}</div>
        <span>${st.name}</span>
      </button>`).join('');
    grid.querySelectorAll('[data-wa-id]').forEach((btn) => {
      btn.onclick = () => {
        const st = WORD_ART_STYLES.find((x) => x.id === btn.dataset.waId);
        addPageObject({
          type: 'wordart',
          name: `Word Art: ${st.name}`,
          wordArtStyle: st.id,
          text,
          colorA: st.colorA,
          colorB: st.colorB,
          stroke: st.stroke,
          strokeWidth: st.stroke ? 2.4 : 0,
          fontFamily: st.font,
          fontSize: 52,
          curved: st.curved,
          shadow: true,
          x: 10,
          y: 18,
          w: 80,
          h: st.curved ? 24 : 18
        });
        closeModal();
        toast(`Inserted ${st.name} Word Art!`, 'ok');
      };
    });
  };
  $('#waTextInput').oninput = paint;
  paint();
}

function addFloatingImageFromPicker() {
  pickImageFile().then((img) => {
    if (!img) return;
    addPageObject({
      type: 'image',
      name: img.name || 'Image',
      src: img.dataUrl,
      objectFit: 'cover',
      frameStyle: 'rounded',
      filter: 'none',
      borderWidth: 0,
      borderColor: '#7c3aed',
      borderRadius: 10,
      caption: '',
      x: 18,
      y: 22,
      w: 58,
      h: 34
    });
    toast(`Inserted image "${img.name}" — drag & resize freely!`, 'ok');
  });
}

function addNewTextBox() {
  addPageObject({
    type: 'textbox',
    name: 'Text Box',
    text: 'Write your story note, speech, or callout here.\nDouble-click to edit.',
    fill: '#fff8e7',
    transparent: false,
    stroke: '#d8b4fe',
    strokeWidth: 1.5,
    borderRadius: 10,
    padding: 12,
    textColor: '#1f1629',
    fontFamily: 'Georgia, serif',
    fontSize: 11,
    align: 'left',
    valign: 'top',
    bold: false,
    italic: false,
    shadow: true,
    x: 16,
    y: 34,
    w: 52,
    h: 22
  });
  toast('Text Box added — drag or double-click to edit!', 'ok');
}

// ===== PAGE / CHAPTER / SECTION MUTATIONS =====
function addPage(afterIndex = state.activePageIndex, opts = {}) {
  snapshotHistory();
  const basePage = state.book.pages[afterIndex] || state.book.pages[state.book.pages.length - 1];
  const newPage = {
    id: uid('pg'),
    kind: opts.kind || 'body',
    sectionId: opts.sectionId || basePage?.sectionId || state.book.sections[0].id,
    chapterId: opts.chapterId || basePage?.chapterId || state.book.chapters[0].id,
    isChapterStart: !!opts.isChapterStart,
    hideHeaderFooter: !!opts.hideHeaderFooter,
    columns: opts.columns || 1,
    dropCap: !!opts.dropCap,
    backgroundColor: opts.backgroundColor || state.book.layout.paperColor || '#fffdf8',
    textColor: opts.textColor || '#1f1629',
    borderStyle: opts.borderStyle || 'none',
    html: opts.html ?? `<p>Start writing on this new page…</p>`,
    narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
  };
  const insertAt = Math.min(state.book.pages.length, afterIndex + 1);
  state.book.pages.splice(insertAt, 0, newPage);
  state.activePageIndex = insertAt;
  markDirty(false);
  renderAll();
  toast(`Added page ${insertAt + 1}`, 'ok');
}

function duplicatePage(idx = state.activePageIndex) {
  snapshotHistory();
  const src = state.book.pages[idx];
  if (!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = uid('pg');
  state.book.pages.splice(idx + 1, 0, copy);
  state.activePageIndex = idx + 1;
  markDirty(false);
  renderAll();
  toast(`Duplicated page ${idx + 1}`, 'ok');
}

function deletePage(idx = state.activePageIndex) {
  if (state.book.pages.length <= 1) return toast('A book must have at least one page.', 'err');
  if (!confirm(`Delete page ${idx + 1}?`)) return;
  snapshotHistory();
  state.book.pages.splice(idx, 1);
  clampActivePage();
  markDirty(false);
  renderAll();
  toast('Page deleted', 'info');
}

function movePage(fromIdx, toIdx) {
  if (fromIdx === toIdx || toIdx < 0 || toIdx >= state.book.pages.length) return;
  snapshotHistory();
  const [moved] = state.book.pages.splice(fromIdx, 1);
  state.book.pages.splice(toIdx, 0, moved);
  state.activePageIndex = toIdx;
  markDirty(false);
  renderAll();
}

function addChapter(titlePrompt) {
  const num = state.book.chapters.filter((c) => c.number).length + 1;
  const title = typeof titlePrompt === 'string' && titlePrompt.trim()
    ? titlePrompt.trim()
    : `New Chapter ${num}`;
  snapshotHistory();
  const storySec = state.book.sections.find((s) => s.numberingFormat === 'arabic') || state.book.sections[0];
  const ch = {
    id: uid('ch'),
    number: String(num),
    title,
    sectionId: storySec.id,
    bgm: { type: 'preset', presetId: 'none', name: 'None (Silent)', volume: 0.6, loop: true, dataUrl: '' }
  };
  state.book.chapters.push(ch);
  addPage(state.activePageIndex, {
    chapterId: ch.id,
    sectionId: storySec.id,
    isChapterStart: true,
    dropCap: true,
    html: `<p class="chapter-kicker">Chapter ${ch.number}</p><h2 class="chapter-heading">${escapeHtml(ch.title)}</h2><p>Begin this chapter here. Assign its unique ambient BGM or import an audio track in the Audio Studio.</p>`
  });
}

function addSectionBreak() {
  openModal('Insert Section Break (InDesign Numbering)', `
    <div class="prop-field" style="margin-bottom:10px;">
      <label>Section Name</label>
      <input type="text" id="secName" value="Part ${state.book.sections.length + 1}">
    </div>
    <div class="prop-grid-2">
      <div class="prop-field">
        <label>Page Number Format</label>
        <select id="secFmt">
          <option value="arabic">1, 2, 3 (Arabic)</option>
          <option value="roman-lower">i, ii, iii (Roman Lower)</option>
          <option value="roman-upper">I, II, III (Roman Upper)</option>
          <option value="alpha-lower">a, b, c (Alpha Lower)</option>
          <option value="alpha-upper">A, B, C (Alpha Upper)</option>
          <option value="none">None (Hidden)</option>
        </select>
      </div>
      <div class="prop-field">
        <label>Start Number</label>
        <input type="number" id="secStart" value="1" min="1">
      </div>
    </div>
    <label style="display:flex;align-items:center;gap:8px;margin-top:8px;font-size:12px;">
      <input type="checkbox" id="secRestart" checked> Restart page numbering at this section
    </label>
    <label style="display:flex;align-items:center;gap:8px;margin-top:6px;font-size:12px;">
      <input type="checkbox" id="secShowHF" checked> Show Headers &amp; Footers in this section
    </label>
  `, [
    { label: 'Cancel', cls: 'btn-secondary', onClick: closeModal },
    {
      label: 'Apply to Current Page', cls: 'btn-primary', onClick: () => {
        snapshotHistory();
        const sec = {
          id: uid('sec'),
          name: $('#secName').value.trim() || 'New Section',
          numberingFormat: $('#secFmt').value,
          restartNumbering: $('#secRestart').checked,
          startNumber: Number($('#secStart').value) || 1,
          showHeaderFooter: $('#secShowHF').checked
        };
        state.book.sections.push(sec);
        activePage().sectionId = sec.id;
        markDirty(false);
        closeModal();
        renderAll();
        toast(`Section "${sec.name}" applied to page ${state.activePageIndex + 1}`, 'ok');
      }
    }
  ]);
}

// ===== FIND & REPLACE =====
function openFindReplaceModal() {
  openModal('Find & Replace Across Book', `
    <div class="prop-field" style="margin-bottom:10px;">
      <label>Find text</label>
      <input type="text" id="frFind" placeholder="Word or phrase…">
    </div>
    <div class="prop-field" style="margin-bottom:10px;">
      <label>Replace with</label>
      <input type="text" id="frReplace" placeholder="Replacement text…">
    </div>
    <label style="display:flex;align-items:center;gap:8px;font-size:12px;">
      <input type="checkbox" id="frCase"> Match case
    </label>
    <div id="frResult" class="muted" style="margin-top:10px;"></div>
  `, [
    { label: 'Close', cls: 'btn-secondary', onClick: closeModal },
    {
      label: 'Find Count', cls: 'btn-secondary', onClick: () => {
        const q = $('#frFind').value;
        if (!q) return;
        const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $('#frCase').checked ? 'g' : 'gi');
        let total = 0;
        state.book.pages.forEach((p) => { const m = stripHtml(p.html).match(re); if (m) total += m.length; });
        $('#frResult').textContent = `Found ${total} match(es) across ${state.book.pages.length} pages.`;
      }
    },
    {
      label: 'Replace All', cls: 'btn-primary', onClick: () => {
        const q = $('#frFind').value;
        const rep = $('#frReplace').value;
        if (!q) return;
        snapshotHistory();
        const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $('#frCase').checked ? 'g' : 'gi');
        let count = 0;
        state.book.pages.forEach((p) => {
          const tpl = document.createElement('template');
          tpl.innerHTML = p.html || '';
          const walk = document.createTreeWalker(tpl.content, NodeFilter.SHOW_TEXT);
          let node;
          while ((node = walk.nextNode())) {
            const matches = node.nodeValue.match(re);
            if (matches) {
              count += matches.length;
              node.nodeValue = node.nodeValue.replace(re, rep);
            }
          }
          p.html = tpl.innerHTML;
        });
        markDirty(false);
        renderAll();
        $('#frResult').textContent = `Replaced ${count} occurrence(s).`;
        toast(`Replaced ${count} occurrence(s)`, 'ok');
      }
    }
  ]);
}

// ===== BOOK SETUP MODAL =====
function openBookSetupModal() {
  const md = state.book.metadata;
  const lo = state.book.layout;
  openModal('Book Setup & Document Settings', `
    <div class="prop-grid-2">
      <div class="prop-field"><label>Book Title</label><input type="text" id="bsTitle" value="${escapeHtml(md.title)}"></div>
      <div class="prop-field"><label>Author</label><input type="text" id="bsAuthor" value="${escapeHtml(md.author)}"></div>
    </div>
    <div class="prop-grid-2">
      <div class="prop-field"><label>Subtitle</label><input type="text" id="bsSub" value="${escapeHtml(md.subtitle || '')}"></div>
      <div class="prop-field"><label>Publisher</label><input type="text" id="bsPub" value="${escapeHtml(md.publisher || '')}"></div>
    </div>
    <div class="prop-grid-2">
      <div class="prop-field"><label>ISBN</label><input type="text" id="bsIsbn" value="${escapeHtml(md.isbn || '')}"></div>
      <div class="prop-field"><label>Year</label><input type="text" id="bsYear" value="${escapeHtml(md.year || '')}"></div>
    </div>
    <hr style="border:none;border-top:1px solid var(--border);margin:12px 0;">
    <div class="prop-grid-2">
      <div class="prop-field"><label>Page Size</label>
        <select id="bsSize">${Object.entries(PAGE_SIZES).map(([k, v]) => `<option value="${k}" ${lo.pageSize === k ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
      </div>
      <div class="prop-field"><label>Orientation</label>
        <select id="bsOrient"><option value="portrait" ${lo.orientation === 'portrait' ? 'selected' : ''}>Portrait</option><option value="landscape" ${lo.orientation === 'landscape' ? 'selected' : ''}>Landscape</option></select>
      </div>
    </div>
    <div class="prop-grid-2">
      <div class="prop-field"><label>Custom Width (mm)</label><input type="number" id="bsW" value="${lo.customWidthMm || 148}"></div>
      <div class="prop-field"><label>Custom Height (mm)</label><input type="number" id="bsH" value="${lo.customHeightMm || 210}"></div>
    </div>
    <div class="prop-grid-2">
      <div class="prop-field"><label>Default Body Font</label>
        <select id="bsFont">${FONT_CHOICES.map((f) => `<option value='${f.value}' ${lo.defaultFont === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
      </div>
      <div class="prop-field"><label>Paper Color</label><input type="color" id="bsPaper" value="${lo.paperColor || '#fffdf8'}" style="height:30px;"></div>
    </div>
  `, [
    { label: 'Cancel', cls: 'btn-secondary', onClick: closeModal },
    {
      label: 'Save Settings', cls: 'btn-primary', onClick: () => {
        snapshotHistory();
        md.title = $('#bsTitle').value.trim() || 'Untitled Book';
        md.author = $('#bsAuthor').value.trim();
        md.subtitle = $('#bsSub').value.trim();
        md.publisher = $('#bsPub').value.trim();
        md.isbn = $('#bsIsbn').value.trim();
        md.year = $('#bsYear').value.trim();
        lo.pageSize = $('#bsSize').value;
        lo.orientation = $('#bsOrient').value;
        lo.customWidthMm = Number($('#bsW').value) || 148;
        lo.customHeightMm = Number($('#bsH').value) || 210;
        lo.defaultFont = $('#bsFont').value;
        lo.paperColor = $('#bsPaper').value;
        markDirty(false);
        closeModal();
        renderAll();
        toast('Book settings updated', 'ok');
      }
    }
  ], true);
}

function openShortcutsModal() {
  openModal('Keyboard Shortcuts', `
    <table style="width:100%;font-size:12px;border-collapse:collapse;">
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>Ctrl + S</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Save Project (.seotes)</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>Ctrl + O / N</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Open / New Book</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>Ctrl + Z / Y</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Undo / Redo</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>Ctrl + B / I / U</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Bold / Italic / Underline</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>Ctrl + F</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Find &amp; Replace across book</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>Ctrl + Enter</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Add New Page</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>F5</strong></td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Launch Flippable Story Book Viewer</td></tr>
      <tr><td style="padding:6px;border-bottom:1px solid var(--border-soft);"><strong>← / →</strong> (in Viewer)</td><td style="padding:6px;border-bottom:1px solid var(--border-soft);">Flip Previous / Next Page</td></tr>
      <tr><td style="padding:6px;"><strong>F11</strong></td><td style="padding:6px;">Toggle Focus Mode</td></tr>
    </table>
  `, [{ label: 'Close', cls: 'btn-primary', onClick: closeModal }]);
}

// ===== RIBBON RENDERER =====
function renderRibbon() {
  document.querySelectorAll('.ribbon-tab').forEach((b) => b.classList.toggle('active', b.dataset.rtab === state.ribbonTab));
  const lo = state.book.layout;
  const hf = state.book.headerFooter;
  const body = $('#ribbonBody');

  if (state.ribbonTab === 'home') {
    body.innerHTML = `
      <div class="r-group">
        <select class="r-select" id="rbBlock" style="width:105px;" title="Paragraph Style">
          <option value="P">Normal</option>
          <option value="H1">Title (H1)</option>
          <option value="H2">Heading (H2)</option>
          <option value="H3">Subheading (H3)</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>
        <select class="r-select" id="rbFont" style="width:142px;" title="Font Family">
          ${FONT_CHOICES.map((f) => `<option value='${f.value}'>${f.label}</option>`).join('')}
        </select>
        <select class="r-select" id="rbSize" style="width:58px;" title="Font Size">
          <option value="2">9 pt</option>
          <option value="3" selected>11 pt</option>
          <option value="4">14 pt</option>
          <option value="5">18 pt</option>
          <option value="6">24 pt</option>
          <option value="7">32 pt</option>
        </select>
      </div>
      <div class="r-group">
        <button class="r-btn fmt" data-cmd="bold" title="Bold (Ctrl+B)">B</button>
        <button class="r-btn fmt" data-cmd="italic" style="font-style:italic;" title="Italic (Ctrl+I)">I</button>
        <button class="r-btn fmt" data-cmd="underline" style="text-decoration:underline;" title="Underline (Ctrl+U)">U</button>
        <button class="r-btn fmt" data-cmd="strikeThrough" style="text-decoration:line-through;" title="Strikethrough">S</button>
        <button class="r-btn fmt" data-cmd="subscript" title="Subscript" style="font-size:11px;">x₂</button>
        <button class="r-btn fmt" data-cmd="superscript" title="Superscript" style="font-size:11px;">x²</button>
        <input type="color" class="r-color" id="rbForeColor" value="#1f1629" title="Text Color">
        <input type="color" class="r-color" id="rbHiliteColor" value="#fef08a" title="Highlight Color">
      </div>
      <div class="r-group">
        <button class="r-btn" data-cmd="justifyLeft" title="Align Left">${icon('alignLeft')}</button>
        <button class="r-btn" data-cmd="justifyCenter" title="Align Center">${icon('alignCenter')}</button>
        <button class="r-btn" data-cmd="justifyRight" title="Align Right">${icon('alignRight')}</button>
        <button class="r-btn" data-cmd="justifyFull" title="Justify">${icon('alignJustify')}</button>
      </div>
      <div class="r-group">
        <button class="r-btn" data-cmd="insertUnorderedList" title="Bullet List">${icon('listBullet')}</button>
        <button class="r-btn" data-cmd="insertOrderedList" title="Numbered List">${icon('listNumber')}</button>
        <button class="r-btn" data-cmd="outdent" title="Decrease Indent">⇤</button>
        <button class="r-btn" data-cmd="indent" title="Increase Indent">⇥</button>
        <button class="r-btn" data-cmd="removeFormat" title="Clear Formatting">Tx</button>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbFind">${icon('search')} Find</button>
        <button class="r-btn" id="rbDropCap" title="Toggle Drop Cap on Active Page">Drop Cap</button>
      </div>
    `;
    body.querySelectorAll('[data-cmd]').forEach((btn) => {
      btn.onmousedown = (e) => { e.preventDefault(); execFormat(btn.dataset.cmd); };
    });
    $('#rbBlock').onchange = (e) => execFormat('formatBlock', e.target.value);
    $('#rbFont').onchange = (e) => execFormat('fontName', e.target.value);
    $('#rbSize').onchange = (e) => execFormat('fontSize', e.target.value);
    $('#rbForeColor').oninput = (e) => execFormat('foreColor', e.target.value);
    $('#rbHiliteColor').oninput = (e) => execFormat('hiliteColor', e.target.value);
    $('#rbFind').onclick = openFindReplaceModal;
    $('#rbDropCap').onclick = () => {
      const p = activePage();
      p.dropCap = !p.dropCap;
      markDirty(true);
      renderCanvas();
    };
  } else if (state.ribbonTab === 'insert') {
    body.innerHTML = `
      <div class="r-group">
        <button class="r-btn" id="rbInsFloatImg" title="Insert freely draggable & framed image">${icon('image')} Image</button>
        <button class="r-btn" id="rbInsShape" title="Insert vector shape">${icon('shapes')} Shape</button>
        <button class="r-btn" id="rbInsTextBox" title="Insert floating text box">${icon('textbox')} Text Box</button>
        <button class="r-btn" id="rbInsClipart" title="Insert illustrated storybook clipart">${icon('sticker')} Clipart</button>
        <button class="r-btn" id="rbInsIcon" title="Insert recolorable vector icon">${icon('sparkles')} Icons</button>
        <button class="r-btn" id="rbInsWordArt" title="Insert gradient & curved Word Art">${icon('wordart')} Word Art</button>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbInsImg" title="Insert image inline inside text flow">Inline Img</button>
        <button class="r-btn" id="rbInsTable">${icon('table')} Table</button>
        <button class="r-btn" id="rbInsQuote">${icon('quote')} Quote</button>
        <button class="r-btn" id="rbInsCallout">Callout</button>
        <button class="r-btn" id="rbInsDivider">${icon('divider')} Divider</button>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbAddPage">${icon('filePlus')} Page</button>
        <button class="r-btn" id="rbAddCh">${icon('bookOpen')} Chapter</button>
        <button class="r-btn" id="rbSectionBreak">${icon('hash')} Section</button>
        <button class="r-btn" id="rbInsKicker">Ch. Title</button>
      </div>
    `;
    $('#rbInsFloatImg').onclick = addFloatingImageFromPicker;
    $('#rbInsShape').onclick = openShapesGallery;
    $('#rbInsTextBox').onclick = addNewTextBox;
    $('#rbInsClipart').onclick = openClipartGallery;
    $('#rbInsIcon').onclick = openIconsGallery;
    $('#rbInsWordArt').onclick = openWordArtGallery;
    $('#rbAddPage').onclick = () => addPage(state.activePageIndex);
    $('#rbAddCh').onclick = () => addChapter();
    $('#rbSectionBreak').onclick = addSectionBreak;
    $('#rbInsImg').onclick = async () => {
      const img = await pickImageFile();
      if (!img) return;
      insertHtmlAtCursor(`<figure style="text-align:center;margin:10px auto;"><img src="${img.dataUrl}" alt="${escapeHtml(img.name)}" style="max-width:90%;border-radius:8px;"><figcaption style="font-size:8.5pt;color:#6b6275;font-style:italic;margin-top:4px;">Caption</figcaption></figure><p></p>`);
      toast(`Inserted ${img.name} inline`, 'ok');
    };
    $('#rbInsTable').onclick = () => insertHtmlAtCursor(`<table><thead><tr><th>Column 1</th><th>Column 2</th><th>Column 3</th></tr></thead><tbody><tr><td>Cell 1</td><td>Cell 2</td><td>Cell 3</td></tr><tr><td>Cell 4</td><td>Cell 5</td><td>Cell 6</td></tr></tbody></table><p></p>`);
    $('#rbInsQuote').onclick = () => insertHtmlAtCursor(`<blockquote class="pull-quote">“Write an unforgettable quote or story highlight here.”</blockquote><p></p>`);
    $('#rbInsCallout').onclick = () => insertHtmlAtCursor(`<div class="callout-box"><strong>Note:</strong> Add a character card, trivia box, or author note here.</div><p></p>`);
    $('#rbInsDivider').onclick = () => insertHtmlAtCursor(`<p class="scene-divider">✦ ✦ ✦</p><p></p>`);
    $('#rbInsKicker').onclick = () => insertHtmlAtCursor(`<p class="chapter-kicker">Chapter ${state.book.chapters.length}</p><h2 class="chapter-heading">Chapter Title</h2><p></p>`);
  } else if (state.ribbonTab === 'layout') {
    body.innerHTML = `
      <div class="r-group">
        <span class="r-label">Size</span>
        <select class="r-select" id="rbPageSize">
          ${Object.entries(PAGE_SIZES).map(([k, v]) => `<option value="${k}" ${lo.pageSize === k ? 'selected' : ''}>${v.label}</option>`).join('')}
        </select>
        <select class="r-select" id="rbOrient">
          <option value="portrait" ${lo.orientation === 'portrait' ? 'selected' : ''}>Portrait</option>
          <option value="landscape" ${lo.orientation === 'landscape' ? 'selected' : ''}>Landscape</option>
        </select>
      </div>
      <div class="r-group">
        <button class="r-btn ${lo.spreadMode ? 'active' : ''}" id="rbSpread">${icon('spread')} Facing Pages</button>
        <button class="r-btn ${lo.showGuides ? 'active' : ''}" id="rbGuides">${icon('guides')} Guides</button>
        <button class="r-btn ${lo.showBleed ? 'active' : ''}" id="rbBleed">Bleed Line</button>
        <button class="r-btn ${lo.mirrorMargins ? 'active' : ''}" id="rbMirror">Mirror Margins</button>
      </div>
      <div class="r-group">
        <span class="r-label">Columns</span>
        <button class="r-btn ${activePage().columns === 1 ? 'active' : ''}" data-cols="1">1</button>
        <button class="r-btn ${activePage().columns === 2 ? 'active' : ''}" data-cols="2">2</button>
        <button class="r-btn ${activePage().columns === 3 ? 'active' : ''}" data-cols="3">3</button>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbBookSetup">${icon('settings')} Book Setup…</button>
      </div>
    `;
    $('#rbPageSize').onchange = (e) => { lo.pageSize = e.target.value; markDirty(true); renderCanvas(); };
    $('#rbOrient').onchange = (e) => { lo.orientation = e.target.value; markDirty(true); renderCanvas(); };
    $('#rbSpread').onclick = () => { lo.spreadMode = !lo.spreadMode; markDirty(false); renderRibbon(); renderCanvas(); updateStatusBar(); };
    $('#rbGuides').onclick = () => { lo.showGuides = !lo.showGuides; markDirty(false); renderRibbon(); renderCanvas(); updateStatusBar(); };
    $('#rbBleed').onclick = () => { lo.showBleed = !lo.showBleed; markDirty(false); renderRibbon(); renderCanvas(); };
    $('#rbMirror').onclick = () => { lo.mirrorMargins = !lo.mirrorMargins; markDirty(true); renderRibbon(); renderCanvas(); };
    body.querySelectorAll('[data-cols]').forEach((b) => {
      b.onclick = () => { activePage().columns = Number(b.dataset.cols); markDirty(true); renderRibbon(); renderCanvas(); };
    });
    $('#rbBookSetup').onclick = openBookSetupModal;
  } else if (state.ribbonTab === 'hf') {
    body.innerHTML = `
      <div class="r-group">
        <button class="r-btn ${hf.enabled ? 'active' : ''}" id="rbHfOn">${icon('headerFooter')} Enable H/F</button>
        <button class="r-btn ${hf.differentOddEven ? 'active' : ''}" id="rbHfOddEven">Odd / Even Pages</button>
        <button class="r-btn ${hf.differentFirstPage ? 'active' : ''}" id="rbHfFirst">Different Ch. Start</button>
        <button class="r-btn ${hf.showRuleLine ? 'active' : ''}" id="rbHfRule">Rule Line</button>
      </div>
      <div class="r-group">
        <span class="r-label">Numbering:</span>
        <select class="r-select" id="rbSecFmt">
          <option value="arabic">1, 2, 3</option>
          <option value="roman-lower">i, ii, iii</option>
          <option value="roman-upper">I, II, III</option>
          <option value="alpha-lower">a, b, c</option>
          <option value="alpha-upper">A, B, C</option>
          <option value="none">Hidden</option>
        </select>
        <button class="r-btn" id="rbNewSec">${icon('hash')} New Section</button>
      </div>
      <div class="r-group">
        <button class="r-btn chip" id="rbOpenHfPanel">Edit Templates →</button>
      </div>
    `;
    const curSec = activeSection();
    $('#rbSecFmt').value = curSec.numberingFormat;
    $('#rbSecFmt').onchange = (e) => { curSec.numberingFormat = e.target.value; markDirty(true); renderAll(); };
    $('#rbHfOn').onclick = () => { hf.enabled = !hf.enabled; markDirty(true); renderRibbon(); renderCanvas(); };
    $('#rbHfOddEven').onclick = () => { hf.differentOddEven = !hf.differentOddEven; markDirty(true); renderRibbon(); renderCanvas(); };
    $('#rbHfFirst').onclick = () => { hf.differentFirstPage = !hf.differentFirstPage; markDirty(true); renderRibbon(); renderCanvas(); };
    $('#rbHfRule').onclick = () => { hf.showRuleLine = !hf.showRuleLine; markDirty(true); renderRibbon(); renderCanvas(); };
    $('#rbNewSec').onclick = addSectionBreak;
    $('#rbOpenHfPanel').onclick = () => {
      state.rightTab = 'hf';
      $('#sidebarRight').classList.remove('collapsed');
      renderRightPanel();
    };
  } else if (state.ribbonTab === 'chapters') {
    const ch = activeChapter();
    body.innerHTML = `
      <div class="r-group">
        <button class="r-btn" id="rbChAdd">${icon('plus')} New Chapter</button>
        <span class="r-label">Active: <strong>${escapeHtml(ch?.title || '—')}</strong></span>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbChBgm">${icon('music')} Audio &amp; BGM Studio</button>
        <button class="r-btn" id="rbNarPlay">${icon('play')} Read Current Page</button>
        <button class="r-btn" id="rbNarStop">${icon('stop')} Stop</button>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbLaunchFlip">${icon('bookOpen')} Launch Flipbook (F5)</button>
      </div>
    `;
    $('#rbChAdd').onclick = () => addChapter();
    $('#rbChBgm').onclick = () => setMode('audio');
    $('#rbNarPlay').onclick = () => {
      audio.playChapterBgm(activeChapter());
      previewEditorPageNarration();
    };
    $('#rbNarStop').onclick = () => { editorHighlighter?.clear(); audio.stopNarration(); audio.stopBgm(0.4); };
    $('#rbLaunchFlip').onclick = () => setMode('viewer');
  } else if (state.ribbonTab === 'export') {
    body.innerHTML = `
      <div class="r-group">
        <button class="r-btn" id="rbExpPdf">${icon('printer')} Export PDF</button>
        <button class="r-btn" id="rbExpHtml">${icon('bookOpen')} Standalone Flipbook (.html)</button>
        <button class="r-btn" id="rbExpDoc">${icon('notes')} Export Word (.doc)</button>
        <button class="r-btn" id="rbExpMd">${icon('download')} Export Markdown</button>
      </div>
      <div class="r-group">
        <button class="r-btn" id="rbShortcuts">Shortcuts</button>
      </div>
    `;
    $('#rbExpPdf').onclick = exportPDF;
    $('#rbExpHtml').onclick = exportStandaloneHTML;
    $('#rbExpDoc').onclick = exportWordDoc;
    $('#rbExpMd').onclick = exportMarkdown;
    $('#rbShortcuts').onclick = openShortcutsModal;
  }
}

// ===== LEFT PANEL (Pages / Chapters / Legacy SeOtes Notes) =====
function renderLeftPanel() {
  document.querySelectorAll('.sidebar-left .panel-tab').forEach((b) => b.classList.toggle('active', b.dataset.ltab === state.leftTab));
  const body = $('#leftPanelBody');
  const pageMeta = computePaginationInfo(state.book);

  if (state.leftTab === 'pages') {
    const html = `
      <div class="pages-actions">
        <button class="mini-btn accent" id="lpAddPage">${icon('plus')} Page</button>
        <button class="mini-btn" id="lpAddCh">Ch+</button>
        <button class="mini-btn" id="lpDup" title="Duplicate active page">${icon('copy')}</button>
      </div>
      <div class="thumb-list" id="thumbList">
        ${state.book.pages.map((p, i) => {
          const m = pageMeta[i];
          const ch = state.book.chapters.find((c) => c.id === p.chapterId);
          const hasAudioNar = p.narration?.mode === 'audio' && p.narration?.audioDataUrl;
          const bgmOn = ch?.bgm && ((ch.bgm.type === 'file' && ch.bgm.dataUrl) || (ch.bgm.type === 'preset' && ch.bgm.presetId !== 'none'));
          return `<div class="thumb-card ${i === state.activePageIndex ? 'active' : ''}" data-idx="${i}" draggable="true">
            <div class="thumb-tools">
              <button class="thumb-tool-btn" data-act="up" data-idx="${i}" title="Move Up">${icon('moveUp')}</button>
              <button class="thumb-tool-btn" data-act="down" data-idx="${i}" title="Move Down">${icon('moveDown')}</button>
              <button class="thumb-tool-btn del" data-act="del" data-idx="${i}" title="Delete">${icon('trash')}</button>
            </div>
            <div class="thumb-preview" style="background:${p.backgroundColor || state.book.layout.paperColor};color:${p.textColor || '#1f1629'};">
              <div class="thumb-preview-inner" style="background:${p.backgroundColor || state.book.layout.paperColor};color:${p.textColor || '#1f1629'};">${p.html || '<span style="opacity:0.4;">(Empty page)</span>'}${renderPageObjectsLayerHtml(p, { interactive: false })}</div>
            </div>
            <div class="thumb-meta">
              <span><strong>#${i + 1}</strong> ${m.displayNumber ? `(${m.displayNumber})` : ''}</span>
              <span class="thumb-badges">
                ${p.isChapterStart ? `<span class="badge">CH</span>` : ''}
                ${(p.objects && p.objects.length) ? `<span class="badge" title="${p.objects.length} creative element(s)">✦${p.objects.length}</span>` : ''}
                ${bgmOn ? `<span class="badge amber" title="Chapter BGM active">♪</span>` : ''}
                ${hasAudioNar ? `<span class="badge emerald" title="Recorded audio narration">🎙</span>` : ''}
                ${p.columns > 1 ? `<span class="badge rose">${p.columns}c</span>` : ''}
              </span>
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
    body.innerHTML = html;
    $('#lpAddPage').onclick = () => addPage(state.activePageIndex);
    $('#lpAddCh').onclick = () => addChapter();
    $('#lpDup').onclick = () => duplicatePage(state.activePageIndex);

    body.querySelectorAll('.thumb-card').forEach((card) => {
      const idx = Number(card.dataset.idx);
      card.onclick = (e) => {
        if (e.target.closest('.thumb-tool-btn')) return;
        state.activePageIndex = idx;
        renderCanvas(true);
        renderLeftPanel();
        renderRightPanel();
        updateStatusBar();
      };
      card.ondragstart = () => { state.dragPageIndex = idx; card.classList.add('dragging'); };
      card.ondragend = () => { card.classList.remove('dragging'); body.querySelectorAll('.drag-over').forEach((x) => x.classList.remove('drag-over')); };
      card.ondragover = (e) => { e.preventDefault(); card.classList.add('drag-over'); };
      card.ondragleave = () => card.classList.remove('drag-over');
      card.ondrop = (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');
        if (state.dragPageIndex !== null && state.dragPageIndex !== idx) {
          movePage(state.dragPageIndex, idx);
        }
        state.dragPageIndex = null;
      };
    });
    body.querySelectorAll('.thumb-tool-btn').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.idx);
        const act = btn.dataset.act;
        if (act === 'up') movePage(idx, idx - 1);
        if (act === 'down') movePage(idx, idx + 1);
        if (act === 'del') deletePage(idx);
      };
    });
  } else if (state.leftTab === 'chapters') {
    body.innerHTML = `
      <div class="pages-actions">
        <button class="mini-btn accent" id="lcAddCh">${icon('plus')} Add Chapter</button>
      </div>
      ${state.book.chapters.map((ch) => {
        const pagesInCh = state.book.pages.filter((p) => p.chapterId === ch.id).length;
        const firstIdx = state.book.pages.findIndex((p) => p.chapterId === ch.id);
        return `<div class="prop-section" style="padding:8px;cursor:pointer;" data-jump="${firstIdx}">
          <div class="prop-row" style="margin-bottom:4px;">
            <strong style="font-size:12px;">${ch.number ? `Ch ${ch.number}: ` : ''}${escapeHtml(ch.title)}</strong>
            <span class="badge">${pagesInCh}p</span>
          </div>
          <div class="muted" style="font-size:10.5px;">♪ ${escapeHtml(ch.bgm?.name || ch.bgm?.presetId || 'Silent')}</div>
        </div>`;
      }).join('')}
      <button class="mini-btn" id="lcOpenAudio" style="width:100%;margin-top:6px;">${icon('headphones')} Open BGM Studio</button>
    `;
    $('#lcAddCh').onclick = () => addChapter();
    $('#lcOpenAudio').onclick = () => setMode('audio');
    body.querySelectorAll('[data-jump]').forEach((el) => {
      el.onclick = () => {
        const idx = Number(el.dataset.jump);
        if (idx >= 0) { state.activePageIndex = idx; renderAll(); }
      };
    });
  } else if (state.leftTab === 'notes') {
    const legacy = getLegacySeotesNotes();
    body.innerHTML = `
      <p class="muted" style="margin-top:0;">Legacy <strong>SeOtesv2</strong> notes stored in local storage can be converted directly into book pages.</p>
      ${legacy.length ? legacy.map((n, i) => `
        <div class="prop-section" style="padding:8px;">
          <strong style="font-size:12px;display:block;">${escapeHtml(n.title || '(Untitled Note)')}</strong>
          <p class="muted" style="font-size:11px;margin:4px 0 8px;white-space:pre-wrap;">${escapeHtml((n.content || '').slice(0, 140))}</p>
          <button class="mini-btn" data-imp-note="${i}">Insert as Page</button>
        </div>
      `).join('') : `<div class="prop-section"><p class="muted" style="margin:0;">No legacy SeOtesv2 notes found in this browser/app storage.</p></div>`}
      <button class="mini-btn accent" id="lnQuickNote" style="width:100%;margin-top:6px;">+ Create Scratch Note Page</button>
    `;
    body.querySelectorAll('[data-imp-note]').forEach((btn) => {
      btn.onclick = () => {
        const n = legacy[Number(btn.dataset.impNote)];
        addPage(state.activePageIndex, {
          html: `<h2>${escapeHtml(n.title || 'Note')}</h2><p>${escapeHtml(n.content || '').replace(/\n/g, '<br>')}</p>`
        });
      };
    });
    $('#lnQuickNote').onclick = () => addPage(state.activePageIndex, {
      html: `<h2>Author Note</h2><p>Jot down plot ideas, character sketches, or research notes here.</p>`
    });
  }
}

// ===== PAGINATED SPREAD CANVAS =====
function renderCanvas(scrollToActive = false) {
  const stack = $('#spreadStack');
  const lo = state.book.layout;
  const hfCfg = state.book.headerFooter;
  const dims = getPageDimensionsMm(lo);
  const pageW = Math.round(mmToPx(dims.widthMm));
  const pageH = Math.round(mmToPx(dims.heightMm));
  const pageMeta = computePaginationInfo(state.book);

  // Build spreads: if spreadMode, page 0 stands alone (cover / recto), then pairs [1,2], [3,4]...
  const spreads = [];
  if (lo.spreadMode) {
    spreads.push({ label: 'Front Cover (Recto)', indices: [0] });
    for (let i = 1; i < state.book.pages.length; i += 2) {
      const pair = [i];
      if (i + 1 < state.book.pages.length) pair.push(i + 1);
      spreads.push({
        label: pair.length === 2 ? `Spread: Pages ${pair[0] + 1} – ${pair[1] + 1}` : `Page ${pair[0] + 1}`,
        indices: pair
      });
    }
  } else {
    state.book.pages.forEach((_p, i) => spreads.push({ label: `Page ${i + 1}`, indices: [i] }));
  }

  stack.style.transform = `scale(${state.zoom})`;
  stack.innerHTML = spreads.map((sp) => {
    const pagesHtml = sp.indices.map((idx) => {
      const p = state.book.pages[idx];
      const meta = pageMeta[idx];
      const hf = getEffectiveHeaderFooter(state.book, meta);
      const m = lo.margins || { top: 20, bottom: 20, left: 18, right: 18, inner: 22, outer: 16 };
      const padL = mmToPx(lo.mirrorMargins ? (meta.isOdd ? (m.inner ?? 22) : (m.outer ?? 16)) : (m.left ?? 18));
      const padR = mmToPx(lo.mirrorMargins ? (meta.isOdd ? (m.outer ?? 16) : (m.inner ?? 22)) : (m.right ?? 18));
      const padT = mmToPx(m.top ?? 20);
      const padB = mmToPx(m.bottom ?? 20);
      const bg = p.backgroundColor || lo.paperColor || '#fffdf8';
      const fg = p.textColor || '#1f1629';
      const colsClass = p.columns === 2 ? 'cols-2' : (p.columns === 3 ? 'cols-3' : '');
      const dropClass = p.dropCap ? 'drop-cap' : '';
      const borderClass = p.borderStyle && p.borderStyle !== 'none' ? `border-${p.borderStyle}` : '';

      // Column guide overlays when guides active
      let colGuides = '';
      if (p.columns === 2) {
        colGuides = `<div class="column-guide" style="left:calc(50% - 11px);width:22px;"></div>`;
      } else if (p.columns === 3) {
        colGuides = `<div class="column-guide" style="left:calc(33.33% - 9px);width:18px;"></div><div class="column-guide" style="left:calc(66.66% - 9px);width:18px;"></div>`;
      }

      const headerHtml = hf.header ? `
        <div class="page-header ${hfCfg.showRuleLine ? 'ruled' : ''}" data-hf-edit="${idx}" title="Click to edit Header & Footer templates" style="font-family:${hfCfg.fontFamily};font-size:${hfCfg.fontSizePt}pt;color:${hfCfg.color};">
          <span class="hf-slot">${escapeHtml(hf.header.left)}</span>
          <span class="hf-slot center">${escapeHtml(hf.header.center)}</span>
          <span class="hf-slot right">${escapeHtml(hf.header.right)}</span>
        </div>` : '';

      const footerHtml = hf.footer ? `
        <div class="page-footer ${hfCfg.showRuleLine ? 'ruled' : ''}" data-hf-edit="${idx}" title="Click to edit Header & Footer templates" style="font-family:${hfCfg.fontFamily};font-size:${hfCfg.fontSizePt}pt;color:${hfCfg.color};">
          <span class="hf-slot">${escapeHtml(hf.footer.left)}</span>
          <span class="hf-slot center">${escapeHtml(hf.footer.center)}</span>
          <span class="hf-slot right">${escapeHtml(hf.footer.right)}</span>
        </div>` : '';

      return `<article class="book-page ${idx === state.activePageIndex ? 'active-page' : ''} ${lo.showGuides ? 'show-guides' : ''} ${lo.showBleed ? 'show-bleed' : ''} ${borderClass}"
        data-idx="${idx}"
        style="width:${pageW}px;height:${pageH}px;background:${bg};color:${fg};padding:${padT}px ${padR}px ${padB}px ${padL}px;">
        <div class="page-inner-frame"></div>
        <div class="guide-frame" style="top:${padT}px;right:${padR}px;bottom:${padB}px;left:${padL}px;">${colGuides}</div>
        ${headerHtml}
        <div class="page-body ${colsClass} ${dropClass}" contenteditable="true" spellcheck="true" data-body-idx="${idx}"
          style="font-family:${lo.defaultFont};font-size:${lo.defaultFontSizePt}pt;line-height:${lo.defaultLineHeight};">${p.html || ''}</div>
        ${renderPageObjectsLayerHtml(p, { interactive: true, selectedObjId: idx === state.activePageIndex ? state.selectedObjId : null })}
        ${footerHtml}
      </article>`;
    }).join('');

    return `<div class="spread-row ${lo.spreadMode ? 'is-spread' : ''}">
      <div class="spread-label"><span>${escapeHtml(sp.label)}</span></div>
      ${pagesHtml}
    </div>`;
  }).join('');

  // Bind live editing events
  stack.querySelectorAll('.book-page').forEach((art) => {
    const idx = Number(art.dataset.idx);
    art.addEventListener('mousedown', (e) => {
      const clickedObj = e.target.closest('.seotes-obj');
      let needFull = false;
      if (state.activePageIndex !== idx) {
        state.activePageIndex = idx;
        if (!clickedObj) state.selectedObjId = null;
        stack.querySelectorAll('.book-page').forEach((el) => el.classList.toggle('active-page', Number(el.dataset.idx) === idx));
        needFull = true;
      } else if (!clickedObj && state.selectedObjId) {
        state.selectedObjId = null;
        renderCanvas();
        renderRightPanel();
        return;
      }
      if (needFull) {
        renderLeftPanel();
        renderRightPanel();
        updateStatusBar();
      }
    });
  });

  bindInteractiveObjects(stack, {
    getBook: () => state.book,
    getZoom: () => state.zoom,
    onSelect: (pageIdx, objId) => {
      state.activePageIndex = pageIdx;
      state.selectedObjId = objId;
      state.rightTab = 'object';
      $('#sidebarRight').classList.remove('collapsed');
      renderCanvas();
      renderLeftPanel();
      renderRightPanel();
      updateStatusBar();
    },
    onMutate: () => {
      markDirty(false);
      renderLeftPanel();
      renderRightPanel();
    },
    onDoubleClick: (pageIdx, objId) => openObjectTextEditor(pageIdx, objId)
  });

  stack.querySelectorAll('.page-body').forEach((ed) => {
    const idx = Number(ed.dataset.bodyIdx);
    const checkOverflow = () => {
      const parent = ed.closest('.book-page');
      if (!parent) return;
      const existing = parent.querySelector('.page-overflow-flag');
      const overflowing = ed.scrollHeight > ed.clientHeight + 4;
      if (overflowing && !existing) {
        const flag = document.createElement('div');
        flag.className = 'page-overflow-flag';
        flag.textContent = '⚠ Text Overflow';
        parent.appendChild(flag);
      } else if (!overflowing && existing) {
        existing.remove();
      }
    };
    setTimeout(checkOverflow, 60);

    ed.addEventListener('focus', () => { editorHighlighter?.clear(); snapshotHistory(); });
    ed.addEventListener('input', () => {
      state.book.pages[idx].html = ed.innerHTML;
      markDirty(false);
      checkOverflow();
    });
  });

  stack.querySelectorAll('[data-hf-edit]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      state.activePageIndex = Number(el.dataset.hfEdit);
      state.rightTab = 'hf';
      $('#sidebarRight').classList.remove('collapsed');
      renderRightPanel();
      toast('Edit Header, Footer & Numbering in the right panel →', 'info');
    });
  });

  if (scrollToActive) {
    const el = stack.querySelector(`.book-page[data-idx="${state.activePageIndex}"]`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

// ===== RIGHT INSPECTOR =====
function renderRightPanel() {
  document.querySelectorAll('.sidebar-right .panel-tab').forEach((b) => b.classList.toggle('active', b.dataset.rtab === state.rightTab));
  const body = $('#rightPanelBody');
  const p = activePage();
  const lo = state.book.layout;
  const hf = state.book.headerFooter;
  const ch = activeChapter();
  const sec = activeSection();

  if (state.rightTab === 'page') {
    body.innerHTML = `
      <div class="prop-section">
        <div class="prop-title">Page ${state.activePageIndex + 1} Properties</div>
        <div class="prop-row">
          <label>Page Kind</label>
          <select id="rpKind">
            <option value="cover" ${p.kind === 'cover' ? 'selected' : ''}>Cover</option>
            <option value="frontmatter" ${p.kind === 'frontmatter' ? 'selected' : ''}>Front Matter</option>
            <option value="toc" ${p.kind === 'toc' ? 'selected' : ''}>Table of Contents</option>
            <option value="body" ${p.kind === 'body' ? 'selected' : ''}>Story Body</option>
            <option value="backcover" ${p.kind === 'backcover' ? 'selected' : ''}>Back Cover</option>
          </select>
        </div>
        <div class="prop-row">
          <label>Chapter</label>
          <select id="rpChapter">${state.book.chapters.map((c) => `<option value="${c.id}" ${c.id === p.chapterId ? 'selected' : ''}>${c.number ? `Ch ${c.number}: ` : ''}${escapeHtml(c.title)}</option>`).join('')}</select>
        </div>
        <div class="prop-row">
          <label>Section</label>
          <select id="rpSection">${state.book.sections.map((s) => `<option value="${s.id}" ${s.id === p.sectionId ? 'selected' : ''}>${escapeHtml(s.name)} (${s.numberingFormat})</option>`).join('')}</select>
        </div>
        <div class="prop-row">
          <label>Columns</label>
          <select id="rpCols">
            <option value="1" ${p.columns === 1 ? 'selected' : ''}>1 Column</option>
            <option value="2" ${p.columns === 2 ? 'selected' : ''}>2 Columns</option>
            <option value="3" ${p.columns === 3 ? 'selected' : ''}>3 Columns</option>
          </select>
        </div>
        <div class="prop-row">
          <label>Frame Border</label>
          <select id="rpBorder">
            <option value="none" ${p.borderStyle === 'none' ? 'selected' : ''}>None</option>
            <option value="simple" ${p.borderStyle === 'simple' ? 'selected' : ''}>Thin Line</option>
            <option value="double" ${p.borderStyle === 'double' ? 'selected' : ''}>Double Classic</option>
            <option value="ornate" ${p.borderStyle === 'ornate' ? 'selected' : ''}>Ornate Gold</option>
          </select>
        </div>
        <div class="prop-grid-2" style="margin-top:8px;">
          <div class="prop-field"><label>Page Background</label><input type="color" id="rpBg" value="${p.backgroundColor || lo.paperColor || '#fffdf8'}" style="height:28px;"></div>
          <div class="prop-field"><label>Text Color</label><input type="color" id="rpFg" value="${p.textColor || '#1f1629'}" style="height:28px;"></div>
        </div>
        <label style="display:flex;align-items:center;gap:6px;margin-top:6px;font-size:11.5px;">
          <input type="checkbox" id="rpDropCap" ${p.dropCap ? 'checked' : ''}> Enable Drop Cap
        </label>
        <label style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;">
          <input type="checkbox" id="rpChStart" ${p.isChapterStart ? 'checked' : ''}> Chapter Opening Page
        </label>
        <label style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;">
          <input type="checkbox" id="rpHideHf" ${p.hideHeaderFooter ? 'checked' : ''}> Hide Header/Footer on this page
        </label>
      </div>

      <div class="prop-section">
        <div class="prop-title">Document Margins (mm)</div>
        <div class="prop-grid-2">
          <div class="prop-field"><label>Top</label><input type="number" id="rmTop" value="${lo.margins.top}"></div>
          <div class="prop-field"><label>Bottom</label><input type="number" id="rmBot" value="${lo.margins.bottom}"></div>
          ${lo.mirrorMargins
            ? `<div class="prop-field"><label>Inner (Gutter)</label><input type="number" id="rmInner" value="${lo.margins.inner}"></div>
               <div class="prop-field"><label>Outer</label><input type="number" id="rmOuter" value="${lo.margins.outer}"></div>`
            : `<div class="prop-field"><label>Left</label><input type="number" id="rmLeft" value="${lo.margins.left}"></div>
               <div class="prop-field"><label>Right</label><input type="number" id="rmRight" value="${lo.margins.right}"></div>`}
        </div>
        <div class="prop-grid-2">
          <div class="prop-field"><label>Body Size (pt)</label><input type="number" id="rmFontPt" value="${lo.defaultFontSizePt}" step="0.5" min="7" max="24"></div>
          <div class="prop-field"><label>Line Height</label><input type="number" id="rmLineH" value="${lo.defaultLineHeight}" step="0.05" min="1.1" max="2.4"></div>
        </div>
      </div>

      <div class="prop-section">
        <div class="prop-title">Quick Page Actions</div>
        <div class="pages-actions" style="margin:0;">
          <button class="mini-btn" id="rpDup">Duplicate</button>
          <button class="mini-btn danger" id="rpDel">Delete</button>
        </div>
      </div>
    `;

    $('#rpKind').onchange = (e) => { p.kind = e.target.value; markDirty(true); renderCanvas(); };
    $('#rpChapter').onchange = (e) => { p.chapterId = e.target.value; markDirty(true); renderAll(); };
    $('#rpSection').onchange = (e) => { p.sectionId = e.target.value; markDirty(true); renderAll(); };
    $('#rpCols').onchange = (e) => { p.columns = Number(e.target.value); markDirty(true); renderCanvas(); renderLeftPanel(); };
    $('#rpBorder').onchange = (e) => { p.borderStyle = e.target.value; markDirty(true); renderCanvas(); };
    $('#rpBg').oninput = (e) => { p.backgroundColor = e.target.value; markDirty(false); renderCanvas(); };
    $('#rpFg').oninput = (e) => { p.textColor = e.target.value; markDirty(false); renderCanvas(); };
    $('#rpDropCap').onchange = (e) => { p.dropCap = e.target.checked; markDirty(true); renderCanvas(); };
    $('#rpChStart').onchange = (e) => { p.isChapterStart = e.target.checked; markDirty(true); renderAll(); };
    $('#rpHideHf').onchange = (e) => { p.hideHeaderFooter = e.target.checked; markDirty(true); renderCanvas(); };
    $('#rmTop').onchange = (e) => { lo.margins.top = Number(e.target.value); markDirty(true); renderCanvas(); };
    $('#rmBot').onchange = (e) => { lo.margins.bottom = Number(e.target.value); markDirty(true); renderCanvas(); };
    if (lo.mirrorMargins) {
      $('#rmInner').onchange = (e) => { lo.margins.inner = Number(e.target.value); markDirty(true); renderCanvas(); };
      $('#rmOuter').onchange = (e) => { lo.margins.outer = Number(e.target.value); markDirty(true); renderCanvas(); };
    } else {
      $('#rmLeft').onchange = (e) => { lo.margins.left = Number(e.target.value); markDirty(true); renderCanvas(); };
      $('#rmRight').onchange = (e) => { lo.margins.right = Number(e.target.value); markDirty(true); renderCanvas(); };
    }
    $('#rmFontPt').onchange = (e) => { lo.defaultFontSizePt = Number(e.target.value); markDirty(true); renderCanvas(); };
    $('#rmLineH').onchange = (e) => { lo.defaultLineHeight = Number(e.target.value); markDirty(true); renderCanvas(); };
    $('#rpDup').onclick = () => duplicatePage(state.activePageIndex);
    $('#rpDel').onclick = () => deletePage(state.activePageIndex);
  } else if (state.rightTab === 'object') {
    const objs = ensurePageObjects(p);
    const sortedLayers = [...objs].sort((a, b) => (b.z ?? 1) - (a.z ?? 1));
    const sel = getSelectedObj();

    const quickAddBar = `
      <div class="prop-section">
        <div class="prop-title">Quick Insert</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;">
          <button class="mini-btn" id="qoImg">${icon('image')} Img</button>
          <button class="mini-btn" id="qoShape">${icon('shapes')} Shape</button>
          <button class="mini-btn" id="qoText">${icon('textbox')} Text</button>
          <button class="mini-btn" id="qoClip">${icon('sticker')} Clip</button>
          <button class="mini-btn" id="qoIcon">${icon('sparkles')} Icon</button>
          <button class="mini-btn" id="qoWord">${icon('wordart')} Art</button>
        </div>
      </div>`;

    let selectedControls = `<div class="prop-section"><p class="muted" style="margin:0;">Select any floating image, shape, text box, clipart, icon, or word art on this page to customize its style, position, size, and layer order.</p></div>`;

    if (sel) {
      let specificHtml = '';
      if (sel.type === 'image') {
        specificHtml = `
          <div class="prop-section">
            <div class="prop-title">Image Style</div>
            <div class="prop-row"><label>Frame</label>
              <select id="obFrame">${IMAGE_FRAMES.map((f) => `<option value="${f.id}" ${sel.frameStyle === f.id ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
            </div>
            <div class="prop-row"><label>Filter</label>
              <select id="obFilter">${IMAGE_FILTERS.map((f) => `<option value="${f.id}" ${sel.filter === f.id ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
            </div>
            <div class="prop-row"><label>Fit</label>
              <select id="obFit">
                <option value="cover" ${sel.objectFit !== 'contain' ? 'selected' : ''}>Fill (Crop)</option>
                <option value="contain" ${sel.objectFit === 'contain' ? 'selected' : ''}>Fit Inside</option>
              </select>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Border (px)</label><input type="number" id="obBw" min="0" max="20" value="${sel.borderWidth || 0}"></div>
              <div class="prop-field"><label>Border Color</label><input type="color" id="obBc" value="${sel.borderColor || '#7c3aed'}" style="height:28px;"></div>
            </div>
            <div class="prop-field" style="margin-bottom:6px;"><label>Caption</label><input type="text" id="obCap" value="${escapeHtml(sel.caption || '')}" placeholder="Optional caption…"></div>
            <button class="mini-btn" id="obReplaceImg" style="width:100%;">${icon('image')} Replace Image…</button>
          </div>`;
      } else if (sel.type === 'shape') {
        specificHtml = `
          <div class="prop-section">
            <div class="prop-title">Shape Style</div>
            <div class="prop-row"><label>Shape</label>
              <select id="obShapeId">${SHAPES.map((s) => `<option value="${s.id}" ${sel.shapeId === s.id ? 'selected' : ''}>${s.name}</option>`).join('')}</select>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Fill</label><input type="color" id="obFill" value="${sel.fill || '#f5d0fe'}" style="height:28px;"></div>
              <div class="prop-field"><label>Border</label><input type="color" id="obStroke" value="${sel.stroke || '#7c3aed'}" style="height:28px;"></div>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Border W</label><input type="number" id="obSw" min="0" max="20" value="${sel.strokeWidth ?? 4}"></div>
              <div class="prop-field"><label>Text Size (pt)</label><input type="number" id="obFs" min="7" max="42" value="${sel.fontSize || 11}"></div>
            </div>
            <div class="prop-field" style="margin-bottom:6px;"><label>Label Text</label><input type="text" id="obText" value="${escapeHtml(sel.text || '')}" placeholder="Optional text inside shape…"></div>
            <div class="prop-row"><label>Text Color</label><input type="color" id="obTc" value="${sel.textColor || '#2e1065'}" style="width:46px;height:26px;"></div>
            <label style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;"><input type="checkbox" id="obShadow" ${sel.shadow ? 'checked' : ''}> Drop Shadow</label>
          </div>`;
      } else if (sel.type === 'textbox') {
        specificHtml = `
          <div class="prop-section">
            <div class="prop-title">Text Box Style</div>
            <div class="prop-field" style="margin-bottom:6px;"><label>Text</label><textarea id="obText" rows="4">${escapeHtml(sel.text || '')}</textarea></div>
            <div class="prop-row"><label>Font</label>
              <select id="obFont">${FONT_CHOICES.map((f) => `<option value='${f.value}' ${sel.fontFamily === f.value ? 'selected' : ''}>${f.label}</option>`).join('')}</select>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Size (pt)</label><input type="number" id="obFs" min="7" max="48" value="${sel.fontSize || 11}"></div>
              <div class="prop-field"><label>Radius (px)</label><input type="number" id="obRad" min="0" max="40" value="${sel.borderRadius ?? 10}"></div>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Text Color</label><input type="color" id="obTc" value="${sel.textColor || '#1f1629'}" style="height:28px;"></div>
              <div class="prop-field"><label>Fill Color</label><input type="color" id="obFill" value="${sel.fill || '#fff8e7'}" style="height:28px;"></div>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Border Color</label><input type="color" id="obStroke" value="${sel.stroke || '#d8b4fe'}" style="height:28px;"></div>
              <div class="prop-field"><label>Border (px)</label><input type="number" id="obSw" min="0" max="12" step="0.5" value="${sel.strokeWidth ?? 1.5}"></div>
            </div>
            <div class="prop-row"><label>Align</label>
              <select id="obAlign">
                <option value="left" ${sel.align === 'left' ? 'selected' : ''}>Left</option>
                <option value="center" ${sel.align === 'center' ? 'selected' : ''}>Center</option>
                <option value="right" ${sel.align === 'right' ? 'selected' : ''}>Right</option>
                <option value="justify" ${sel.align === 'justify' ? 'selected' : ''}>Justify</option>
              </select>
            </div>
            <div style="display:flex;gap:12px;margin-top:6px;flex-wrap:wrap;font-size:11.5px;">
              <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" id="obTrans" ${sel.transparent ? 'checked' : ''}> No Fill</label>
              <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" id="obBold" ${sel.bold ? 'checked' : ''}> Bold</label>
              <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" id="obItalic" ${sel.italic ? 'checked' : ''}> Italic</label>
              <label style="display:flex;align-items:center;gap:4px;"><input type="checkbox" id="obShadow" ${sel.shadow ? 'checked' : ''}> Shadow</label>
            </div>
          </div>`;
      } else if (sel.type === 'clipart') {
        specificHtml = `
          <div class="prop-section">
            <div class="prop-title">Clipart Style</div>
            <div class="prop-row"><label>Artwork</label>
              <select id="obClipId">${CLIPART.map((c) => `<option value="${c.id}" ${sel.clipartId === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select>
            </div>
            <div style="display:flex;gap:14px;margin-top:6px;font-size:11.5px;">
              <label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" id="obFlipX" ${sel.flipX ? 'checked' : ''}> Flip Horizontally</label>
              <label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" id="obShadow" ${sel.shadow ? 'checked' : ''}> Drop Shadow</label>
            </div>
          </div>`;
      } else if (sel.type === 'icon') {
        specificHtml = `
          <div class="prop-section">
            <div class="prop-title">Icon Style</div>
            <div class="prop-row"><label>Icon</label>
              <select id="obIconId">${VECTOR_ICONS.map((ic) => `<option value="${ic.id}" ${sel.iconId === ic.id ? 'selected' : ''}>${ic.name}</option>`).join('')}</select>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Icon Color</label><input type="color" id="obColor" value="${sel.color || '#6d28d9'}" style="height:28px;"></div>
              <div class="prop-field"><label>Badge Fill</label><input type="color" id="obBadgeFill" value="${sel.badgeFill || '#f3e8ff'}" style="height:28px;"></div>
            </div>
            <div class="prop-row"><label>Badge Shape</label>
              <select id="obBadge">
                <option value="none" ${sel.badge === 'none' ? 'selected' : ''}>None</option>
                <option value="circle" ${sel.badge === 'circle' ? 'selected' : ''}>Circle</option>
                <option value="rounded" ${sel.badge === 'rounded' ? 'selected' : ''}>Rounded Square</option>
              </select>
            </div>
            <label style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;"><input type="checkbox" id="obShadow" ${sel.shadow ? 'checked' : ''}> Drop Shadow</label>
          </div>`;
      } else if (sel.type === 'wordart') {
        specificHtml = `
          <div class="prop-section">
            <div class="prop-title">Word Art Studio</div>
            <div class="prop-field" style="margin-bottom:6px;"><label>Text</label><input type="text" id="obText" value="${escapeHtml(sel.text || '')}"></div>
            <div class="prop-row"><label>Preset</label>
              <select id="obWaStyle">${WORD_ART_STYLES.map((w) => `<option value="${w.id}" ${sel.wordArtStyle === w.id ? 'selected' : ''}>${w.name}</option>`).join('')}</select>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Gradient A</label><input type="color" id="obColA" value="${sel.colorA || '#f59e0b'}" style="height:28px;"></div>
              <div class="prop-field"><label>Gradient B</label><input type="color" id="obColB" value="${sel.colorB || '#ec4899'}" style="height:28px;"></div>
            </div>
            <div class="prop-grid-2">
              <div class="prop-field"><label>Outline</label><input type="color" id="obStroke" value="${sel.stroke || '#78350f'}" style="height:28px;"></div>
              <div class="prop-field"><label>Outline W</label><input type="number" id="obSw" min="0" max="8" step="0.5" value="${sel.strokeWidth ?? 0}"></div>
            </div>
            <div class="prop-row"><label>Font Size</label><input type="number" id="obFs" min="20" max="110" value="${sel.fontSize || 52}"></div>
            <div style="display:flex;gap:14px;margin-top:6px;font-size:11.5px;">
              <label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" id="obCurved" ${sel.curved ? 'checked' : ''}> Curved Arch</label>
              <label style="display:flex;align-items:center;gap:5px;"><input type="checkbox" id="obShadow" ${sel.shadow !== false ? 'checked' : ''}> Shadow</label>
            </div>
          </div>`;
      }

      selectedControls = `
        ${specificHtml}
        <div class="prop-section">
          <div class="prop-title">Position &amp; Transform <span class="badge">${sel.type}</span></div>
          <div class="prop-grid-2">
            <div class="prop-field"><label>X (%)</label><input type="number" id="obX" step="1" value="${sel.x ?? 20}"></div>
            <div class="prop-field"><label>Y (%)</label><input type="number" id="obY" step="1" value="${sel.y ?? 20}"></div>
            <div class="prop-field"><label>Width (%)</label><input type="number" id="obW" step="1" min="4" value="${sel.w ?? 30}"></div>
            <div class="prop-field"><label>Height (%)</label><input type="number" id="obH" step="1" min="4" value="${sel.h ?? 20}"></div>
          </div>
          <div class="prop-row">
            <label>Rotate (${sel.rotation || 0}°)</label>
            <input type="range" id="obRot" min="-180" max="180" step="1" value="${sel.rotation || 0}" style="accent-color:#7c3aed;">
          </div>
          <div class="prop-row">
            <label>Opacity (${Math.round((sel.opacity ?? 1) * 100)}%)</label>
            <input type="range" id="obOp" min="0.1" max="1" step="0.05" value="${sel.opacity ?? 1}" style="accent-color:#ec4899;">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:4px;margin-top:8px;">
            <button class="mini-btn" id="obFront" title="Bring to Front">Front</button>
            <button class="mini-btn" id="obUp" title="Bring Forward">Up</button>
            <button class="mini-btn" id="obDown" title="Send Backward">Down</button>
            <button class="mini-btn" id="obBack" title="Send to Back">Back</button>
          </div>
          <div class="pages-actions" style="margin:8px 0 0;">
            <button class="mini-btn" id="obLock">${icon('lock')} ${sel.locked ? 'Unlock' : 'Lock'}</button>
            <button class="mini-btn" id="obDup">${icon('copy')} Copy</button>
            <button class="mini-btn danger" id="obDel">${icon('trash')} Del</button>
          </div>
        </div>`;
    }

    const layersHtml = `
      <div class="prop-section">
        <div class="prop-title">${icon('layers')} Page Layers (${sortedLayers.length})</div>
        ${sortedLayers.length ? sortedLayers.map((o) => `
          <div class="obj-layer-item ${sel && o.id === sel.id ? 'active' : ''}" data-layer-sel="${o.id}">
            <span>${o.locked ? '🔒 ' : ''}<strong>${escapeHtml(o.name || o.type)}</strong></span>
            <span class="muted" style="font-size:9.5px;text-transform:uppercase;">${o.type}</span>
          </div>`).join('') : '<p class="muted" style="margin:0;">No floating elements on this page yet.</p>'}
      </div>`;

    body.innerHTML = quickAddBar + selectedControls + layersHtml;

    // Quick insert buttons
    $('#qoImg').onclick = addFloatingImageFromPicker;
    $('#qoShape').onclick = openShapesGallery;
    $('#qoText').onclick = addNewTextBox;
    $('#qoClip').onclick = openClipartGallery;
    $('#qoIcon').onclick = openIconsGallery;
    $('#qoWord').onclick = openWordArtGallery;

    body.querySelectorAll('[data-layer-sel]').forEach((el) => {
      el.onclick = () => {
        state.selectedObjId = el.dataset.layerSel;
        renderCanvas();
        renderRightPanel();
      };
    });

    if (sel) {
      const bindVal = (id, key, parse = (v) => v, rerenderPanel = false) => {
        const el = $(id);
        if (!el) return;
        const ev = el.type === 'text' || el.tagName === 'TEXTAREA' || el.type === 'color' || el.type === 'range' ? 'input' : 'change';
        el.addEventListener(ev, () => {
          sel[key] = parse(el.type === 'checkbox' ? el.checked : el.value);
          markDirty(false);
          renderCanvas();
          if (rerenderPanel) renderRightPanel();
        });
      };

      // Transform & layer
      bindVal('#obX', 'x', Number);
      bindVal('#obY', 'y', Number);
      bindVal('#obW', 'w', (v) => Math.max(4, Number(v) || 10));
      bindVal('#obH', 'h', (v) => Math.max(4, Number(v) || 10));
      bindVal('#obRot', 'rotation', Number);
      bindVal('#obOp', 'opacity', Number);
      $('#obFront').onclick = () => reorderSelectedObj('front');
      $('#obUp').onclick = () => reorderSelectedObj('up');
      $('#obDown').onclick = () => reorderSelectedObj('down');
      $('#obBack').onclick = () => reorderSelectedObj('back');
      $('#obLock').onclick = () => { sel.locked = !sel.locked; markDirty(false); renderCanvas(); renderRightPanel(); };
      $('#obDup').onclick = duplicateSelectedObj;
      $('#obDel').onclick = deleteSelectedObj;

      // Type-specific bindings
      if (sel.type === 'image') {
        bindVal('#obFrame', 'frameStyle', String);
        bindVal('#obFilter', 'filter', String);
        bindVal('#obFit', 'objectFit', String);
        bindVal('#obBw', 'borderWidth', Number);
        bindVal('#obBc', 'borderColor', String);
        bindVal('#obCap', 'caption', String);
        $('#obReplaceImg').onclick = async () => {
          const img = await pickImageFile();
          if (!img) return;
          snapshotHistory();
          sel.src = img.dataUrl;
          sel.name = img.name;
          markDirty(false);
          renderCanvas();
          renderRightPanel();
        };
      } else if (sel.type === 'shape') {
        bindVal('#obShapeId', 'shapeId', String);
        bindVal('#obFill', 'fill', String);
        bindVal('#obStroke', 'stroke', String);
        bindVal('#obSw', 'strokeWidth', Number);
        bindVal('#obFs', 'fontSize', Number);
        bindVal('#obText', 'text', String);
        bindVal('#obTc', 'textColor', String);
        bindVal('#obShadow', 'shadow', Boolean);
      } else if (sel.type === 'textbox') {
        bindVal('#obText', 'text', String);
        bindVal('#obFont', 'fontFamily', String);
        bindVal('#obFs', 'fontSize', Number);
        bindVal('#obRad', 'borderRadius', Number);
        bindVal('#obTc', 'textColor', String);
        bindVal('#obFill', 'fill', String);
        bindVal('#obStroke', 'stroke', String);
        bindVal('#obSw', 'strokeWidth', Number);
        bindVal('#obAlign', 'align', String);
        bindVal('#obTrans', 'transparent', Boolean);
        bindVal('#obBold', 'bold', Boolean);
        bindVal('#obItalic', 'italic', Boolean);
        bindVal('#obShadow', 'shadow', Boolean);
      } else if (sel.type === 'clipart') {
        bindVal('#obClipId', 'clipartId', String);
        bindVal('#obFlipX', 'flipX', Boolean);
        bindVal('#obShadow', 'shadow', Boolean);
      } else if (sel.type === 'icon') {
        bindVal('#obIconId', 'iconId', String);
        bindVal('#obColor', 'color', String);
        bindVal('#obBadgeFill', 'badgeFill', String);
        bindVal('#obBadge', 'badge', String);
        bindVal('#obShadow', 'shadow', Boolean);
      } else if (sel.type === 'wordart') {
        bindVal('#obText', 'text', String);
        bindVal('#obColA', 'colorA', String);
        bindVal('#obColB', 'colorB', String);
        bindVal('#obStroke', 'stroke', String);
        bindVal('#obSw', 'strokeWidth', Number);
        bindVal('#obFs', 'fontSize', Number);
        bindVal('#obCurved', 'curved', Boolean);
        bindVal('#obShadow', 'shadow', Boolean);
        $('#obWaStyle').onchange = (e) => {
          const st = WORD_ART_STYLES.find((w) => w.id === e.target.value);
          if (!st) return;
          sel.wordArtStyle = st.id;
          sel.colorA = st.colorA;
          sel.colorB = st.colorB;
          sel.stroke = st.stroke;
          sel.strokeWidth = st.stroke ? 2.4 : 0;
          sel.fontFamily = st.font;
          sel.curved = st.curved;
          markDirty(true);
          renderCanvas();
          renderRightPanel();
        };
      }
    }
  } else if (state.rightTab === 'hf') {
    const tokens = ['{{page}}', '{{totalPages}}', '{{sectionPages}}', '{{chapter}}', '{{chapterTitle}}', '{{section}}', '{{bookTitle}}', '{{author}}', '{{date}}'];
    const makeSlotEditor = (band, slot, label) => `
      <div style="margin-bottom:8px;">
        <div class="r-label" style="margin-bottom:3px;font-weight:600;">${label}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;">
          <input type="text" data-hf-band="${band}" data-hf-slot="${slot}" data-hf-pos="left" placeholder="Left" value="${escapeHtml(hf[band][slot].left)}" style="padding:4px 5px;font-size:10.5px;background:var(--bg-input);color:var(--text);border:1px solid var(--border);border-radius:4px;">
          <input type="text" data-hf-band="${band}" data-hf-slot="${slot}" data-hf-pos="center" placeholder="Center" value="${escapeHtml(hf[band][slot].center)}" style="padding:4px 5px;font-size:10.5px;background:var(--bg-input);color:var(--text);border:1px solid var(--border);border-radius:4px;">
          <input type="text" data-hf-band="${band}" data-hf-slot="${slot}" data-hf-pos="right" placeholder="Right" value="${escapeHtml(hf[band][slot].right)}" style="padding:4px 5px;font-size:10.5px;background:var(--bg-input);color:var(--text);border:1px solid var(--border);border-radius:4px;">
        </div>
      </div>
    `;
    body.innerHTML = `
      <div class="prop-section">
        <div class="prop-title">Click Token to Insert</div>
        <div class="token-pills">
          ${tokens.map((t) => `<span class="token-pill" data-tok="${t}">${t}</span>`).join('')}
        </div>
      </div>
      <div class="prop-section">
        <div class="prop-title">Running Headers</div>
        ${makeSlotEditor('header', 'odd', 'Odd (Right / Recto)')}
        ${makeSlotEditor('header', 'even', 'Even (Left / Verso)')}
        ${makeSlotEditor('header', 'first', 'Chapter Start Page')}
      </div>
      <div class="prop-section">
        <div class="prop-title">Running Footers</div>
        ${makeSlotEditor('footer', 'odd', 'Odd (Right / Recto)')}
        ${makeSlotEditor('footer', 'even', 'Even (Left / Verso)')}
        ${makeSlotEditor('footer', 'first', 'Chapter Start Page')}
      </div>
      <div class="prop-section">
        <div class="prop-title">Style &amp; Section Numbering</div>
        <div class="prop-grid-2">
          <div class="prop-field"><label>H/F Size (pt)</label><input type="number" id="hfPt" value="${hf.fontSizePt}" step="0.5"></div>
          <div class="prop-field"><label>Color</label><input type="color" id="hfColor" value="${hf.color || '#6b6275'}" style="height:28px;"></div>
        </div>
        <div class="prop-row">
          <label>Section Format</label>
          <select id="hfSecFmt">
            <option value="arabic" ${sec.numberingFormat === 'arabic' ? 'selected' : ''}>1, 2, 3</option>
            <option value="roman-lower" ${sec.numberingFormat === 'roman-lower' ? 'selected' : ''}>i, ii, iii</option>
            <option value="roman-upper" ${sec.numberingFormat === 'roman-upper' ? 'selected' : ''}>I, II, III</option>
            <option value="alpha-lower" ${sec.numberingFormat === 'alpha-lower' ? 'selected' : ''}>a, b, c</option>
            <option value="alpha-upper" ${sec.numberingFormat === 'alpha-upper' ? 'selected' : ''}>A, B, C</option>
            <option value="none" ${sec.numberingFormat === 'none' ? 'selected' : ''}>None</option>
          </select>
        </div>
        <div class="prop-row">
          <label>Start Number</label>
          <input type="number" id="hfSecStart" value="${sec.startNumber || 1}" min="1">
        </div>
        <label style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:11.5px;">
          <input type="checkbox" id="hfSecRestart" ${sec.restartNumbering ? 'checked' : ''}> Restart numbering in "${escapeHtml(sec.name)}"
        </label>
      </div>
    `;
    body.querySelectorAll('[data-hf-band]').forEach((inp) => {
      inp.onfocus = () => { state.lastFocusedHfInput = inp; };
      inp.oninput = () => {
        hf[inp.dataset.hfBand][inp.dataset.hfSlot][inp.dataset.hfPos] = inp.value;
        markDirty(false);
        renderCanvas();
      };
    });
    body.querySelectorAll('[data-tok]').forEach((pill) => {
      pill.onclick = () => {
        const inp = state.lastFocusedHfInput;
        if (!inp || !document.body.contains(inp)) return toast('Click a Header/Footer slot box first.', 'info');
        inp.value = (inp.value ? inp.value + ' ' : '') + pill.dataset.tok;
        inp.dispatchEvent(new Event('input'));
        inp.focus();
      };
    });
    $('#hfPt').onchange = (e) => { hf.fontSizePt = Number(e.target.value); markDirty(true); renderCanvas(); };
    $('#hfColor').oninput = (e) => { hf.color = e.target.value; markDirty(false); renderCanvas(); };
    $('#hfSecFmt').onchange = (e) => { sec.numberingFormat = e.target.value; markDirty(true); renderAll(); };
    $('#hfSecStart').onchange = (e) => { sec.startNumber = Number(e.target.value) || 1; markDirty(true); renderAll(); };
    $('#hfSecRestart').onchange = (e) => { sec.restartNumbering = e.target.checked; markDirty(true); renderAll(); };
  } else if (state.rightTab === 'audio') {
    const nar = p.narration || (p.narration = { mode: 'tts', script: '', audioDataUrl: '', audioName: '' });
    const isRec = state.recordingPageId === p.id;
    body.innerHTML = `
      <div class="prop-section">
        <div class="prop-title">Chapter BGM — ${escapeHtml(ch?.title || '')}</div>
        <div class="prop-row">
          <label>Ambient Preset</label>
          <select id="raBgmPreset">
            ${BGM_PRESETS.map((pr) => `<option value="${pr.id}" ${(ch?.bgm?.type === 'preset' && ch?.bgm?.presetId === pr.id) ? 'selected' : ''}>${pr.name}</option>`).join('')}
          </select>
        </div>
        <div class="prop-row">
          <label>Track Vol (${Math.round((ch?.bgm?.volume ?? 0.6) * 100)}%)</label>
          <input type="range" id="raBgmVol" min="0" max="1" step="0.05" value="${ch?.bgm?.volume ?? 0.6}" style="accent-color:#7c3aed;">
        </div>
        <div class="pages-actions" style="margin-top:8px;margin-bottom:0;">
          <button class="mini-btn" id="raPickBgm">${icon('music')} Import MP3</button>
          <button class="mini-btn accent" id="raTestBgm">${icon('play')} Preview</button>
          <button class="mini-btn" id="raStopBgm">${icon('stop')}</button>
        </div>
        ${ch?.bgm?.type === 'file' && ch.bgm.dataUrl ? `<p class="muted" style="margin:6px 0 0;">Custom: <strong>${escapeHtml(ch.bgm.name)}</strong></p>` : ''}
      </div>

      <div class="prop-section">
        <div class="prop-title">Page ${state.activePageIndex + 1} Narration</div>
        <div class="prop-row">
          <label>Mode</label>
          <select id="raNarMode">
            <option value="tts" ${nar.mode !== 'audio' ? 'selected' : ''}>Text-to-Speech (Auto)</option>
            <option value="audio" ${nar.mode === 'audio' ? 'selected' : ''}>Recorded / Imported Audio</option>
          </select>
        </div>
        <div class="prop-field" style="margin-bottom:8px;">
          <label>Custom TTS Script (leave blank to read page text)</label>
          <textarea id="raScript" rows="4" placeholder="Optional narration script…">${escapeHtml(nar.script || '')}</textarea>
        </div>
        <div class="pages-actions" style="margin-bottom:6px;">
          <button class="mini-btn" id="raImportNar">${icon('download')} Audio</button>
          <button class="mini-btn ${isRec ? 'danger' : ''}" id="raRecNar">${isRec ? '<span class="rec-dot"></span> Stop Rec' : `${icon('mic')} Record`}</button>
        </div>
        ${nar.audioDataUrl ? `<p class="muted" style="margin:4px 0 6px;">Attached: <strong>${escapeHtml(nar.audioName || 'audio')}</strong> <button class="r-btn chip" id="raClearNar" style="height:20px;margin-left:4px;">Remove</button></p>` : ''}
        <div class="pages-actions" style="margin:0;">
          <button class="mini-btn accent" id="raPlayNar">${icon('play')} Preview Page</button>
          <button class="mini-btn" id="raStopNar">${icon('stop')} Stop</button>
        </div>
      </div>

      <div class="prop-section">
        <div class="prop-title">Narration Highlight Color</div>
        <div class="prop-row">
          <label style="display:flex;align-items:center;gap:6px;"><input type="checkbox" id="raHlEnabled" ${state.book.audioSettings.narrationHighlightEnabled !== false ? 'checked' : ''}> Highlight spoken text</label>
          <input type="color" id="raHlColor" value="${state.book.audioSettings.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR}" style="width:42px;height:26px;padding:1px;border:1px solid var(--border);border-radius:5px;background:var(--bg-input);cursor:pointer;">
        </div>
        <div class="hl-swatch-row" style="margin:6px 0 8px;">
          ${HIGHLIGHT_SWATCHES.map((sw) => `<button type="button" class="hl-swatch ${(state.book.audioSettings.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR).toLowerCase() === sw.hex ? 'active' : ''}" data-ra-hl="${sw.hex}" title="${sw.name}" style="background:${sw.hex};"></button>`).join('')}
        </div>
        <div class="prop-row">
          <label>Highlight Style</label>
          <select id="raHlMode">
            <option value="word" ${state.book.audioSettings.narrationHighlightMode !== 'sentence' ? 'selected' : ''}>Word + Sentence Tint</option>
            <option value="sentence" ${state.book.audioSettings.narrationHighlightMode === 'sentence' ? 'selected' : ''}>Full Sentence</option>
          </select>
        </div>
      </div>
      <button class="mini-btn" id="raFullStudio" style="width:100%;">${icon('headphones')} Open Full Audio Studio</button>
    `;

    $('#raBgmPreset').onchange = (e) => {
      const pr = BGM_PRESETS.find((x) => x.id === e.target.value) || BGM_PRESETS[0];
      ch.bgm = { type: 'preset', presetId: pr.id, name: pr.name, volume: ch.bgm?.volume ?? 0.6, loop: true, dataUrl: '' };
      markDirty(true);
      renderLeftPanel();
      toast(`Chapter BGM: ${pr.name}`, 'ok');
    };
    $('#raBgmVol').oninput = (e) => { ch.bgm.volume = Number(e.target.value); markDirty(false); audio.applySettings(state.book.audioSettings); };
    $('#raPickBgm').onclick = async () => {
      const f = await pickAudioFile(`Import BGM for ${ch.title}`);
      if (!f) return;
      ch.bgm = { type: 'file', presetId: 'none', name: f.name, volume: ch.bgm?.volume ?? 0.65, loop: true, dataUrl: f.dataUrl };
      markDirty(true);
      renderRightPanel();
      renderLeftPanel();
      toast(`Loaded BGM: ${f.name}`, 'ok');
    };
    $('#raTestBgm').onclick = () => { audio.applySettings(state.book.audioSettings); audio.playChapterBgm(ch, true); };
    $('#raStopBgm').onclick = () => audio.stopBgm(0.5);
    $('#raNarMode').onchange = (e) => { nar.mode = e.target.value; markDirty(true); };
    $('#raScript').oninput = (e) => { nar.script = e.target.value; markDirty(false); };
    $('#raImportNar').onclick = async () => {
      const f = await pickAudioFile('Import Page Narration Audio');
      if (!f) return;
      nar.mode = 'audio';
      nar.audioDataUrl = f.dataUrl;
      nar.audioName = f.name;
      markDirty(true);
      renderRightPanel();
      renderLeftPanel();
      toast(`Attached narration: ${f.name}`, 'ok');
    };
    $('#raRecNar').onclick = async () => {
      if (state.recordingPageId === p.id) {
        try {
          const rec = await audio.stopRecording();
          nar.mode = 'audio';
          nar.audioDataUrl = rec.dataUrl;
          nar.audioName = rec.name;
          state.recordingPageId = null;
          markDirty(true);
          renderRightPanel();
          renderLeftPanel();
          toast('Recording saved to page!', 'ok');
        } catch (err) { toast(String(err.message || err), 'err'); }
      } else {
        try {
          await audio.startRecording();
          state.recordingPageId = p.id;
          renderRightPanel();
          toast('Recording microphone… click Stop Rec when done.', 'info');
        } catch (err) { toast(String(err.message || err), 'err'); }
      }
    };
    if ($('#raClearNar')) {
      $('#raClearNar').onclick = () => { nar.audioDataUrl = ''; nar.audioName = ''; nar.mode = 'tts'; markDirty(true); renderRightPanel(); renderLeftPanel(); };
    }
    $('#raPlayNar').onclick = () => previewEditorPageNarration();
    $('#raStopNar').onclick = () => { editorHighlighter?.clear(); audio.stopNarration(); };
    $('#raHlEnabled').onchange = (e) => { setHighlightPref({ enabled: e.target.checked }); };
    $('#raHlColor').oninput = (e) => {
      setHighlightPref({ color: e.target.value, enabled: true });
      body.querySelectorAll('[data-ra-hl]').forEach((sw) => sw.classList.toggle('active', sw.dataset.raHl === e.target.value.toLowerCase()));
    };
    $('#raHlMode').onchange = (e) => { setHighlightPref({ mode: e.target.value }); };
    body.querySelectorAll('[data-ra-hl]').forEach((sw) => {
      sw.onclick = () => {
        setHighlightPref({ color: sw.dataset.raHl, enabled: true });
        renderRightPanel();
        toast(`Highlight color: ${sw.title}`, 'ok');
      };
    });
    $('#raFullStudio').onclick = () => setMode('audio');
  }
}

// ===== AUDIO & BGM STUDIO VIEW =====
function renderAudioStudio() {
  const el = $('#audioStudio');
  const as = state.book.audioSettings;
  const voices = audio.listVoices();

  el.innerHTML = `
    <div class="audio-studio-inner">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap;gap:12px;">
        <div>
          <h2 style="margin:0;font-size:20px;">${icon('headphones')} Audio, Narration &amp; Chapter BGM Studio</h2>
          <p class="muted" style="margin:4px 0 0;">Configure smooth crossfading chapter soundtracks, narration ducking, and TTS voices for your flippable storybook.</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn-secondary" id="asStopAll">${icon('stop')} Stop All Audio</button>
          <button class="btn-primary" id="asPreviewBook">${icon('bookOpen')} Test in Flipbook</button>
        </div>
      </div>

      <div class="audio-card">
        <div class="prop-title">Master Audio &amp; Narration Mixer</div>
        <div class="audio-grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));">
          <div class="prop-field">
            <label>Master BGM Volume (${Math.round((as.bgmMasterVolume ?? 0.35) * 100)}%)</label>
            <input type="range" id="asMasterVol" min="0" max="1" step="0.02" value="${as.bgmMasterVolume ?? 0.35}" style="accent-color:#7c3aed;">
          </div>
          <div class="prop-field">
            <label>Chapter Crossfade (${as.crossfadeSeconds ?? 2.2}s)</label>
            <input type="range" id="asFade" min="0.4" max="6" step="0.2" value="${as.crossfadeSeconds ?? 2.2}" style="accent-color:#ec4899;">
          </div>
          <div class="prop-field">
            <label>TTS Voice</label>
            <select id="asVoice">
              <option value="">System Default Voice</option>
              ${voices.map((v) => `<option value="${escapeHtml(v.name)}" ${as.ttsVoice === v.name ? 'selected' : ''}>${escapeHtml(v.name)} (${v.lang})</option>`).join('')}
            </select>
          </div>
          <div class="prop-field">
            <label>TTS Speed (${as.ttsRate ?? 0.96}×)</label>
            <input type="range" id="asRate" min="0.6" max="1.6" step="0.04" value="${as.ttsRate ?? 0.96}" style="accent-color:#f59e0b;">
          </div>
        </div>
        <div style="display:flex;gap:18px;margin-top:12px;flex-wrap:wrap;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;"><input type="checkbox" id="asBgmEn" ${as.bgmEnabled ? 'checked' : ''}> Enable Chapter BGM</label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;"><input type="checkbox" id="asDuck" ${as.duckWhileNarrating ? 'checked' : ''}> Auto-Duck BGM During Narration</label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;"><input type="checkbox" id="asFlipSnd" ${as.flipSoundEnabled !== false ? 'checked' : ''}> Paper Page-Flip Sound</label>
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;"><input type="checkbox" id="asAutoAdv" ${as.autoAdvanceOnNarrationEnd ? 'checked' : ''}> Auto-Flip Page When Narration Ends</label>
        </div>

        <hr style="border:none;border-top:1px solid var(--border);margin:14px 0;">
        <div class="prop-title">Narration Text Highlighting Preference</div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;">
          <label style="display:flex;align-items:center;gap:6px;font-size:12px;">
            <input type="checkbox" id="asHlEn" ${as.narrationHighlightEnabled !== false ? 'checked' : ''}> Highlight text while narrating
          </label>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div class="hl-swatch-row">
              ${HIGHLIGHT_SWATCHES.map((sw) => `<button type="button" class="hl-swatch ${(as.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR).toLowerCase() === sw.hex ? 'active' : ''}" data-as-hl="${sw.hex}" title="${sw.name}" style="background:${sw.hex};"></button>`).join('')}
            </div>
            <input type="color" id="asHlColor" value="${as.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR}" title="Pick custom narration highlight color" style="width:38px;height:26px;padding:1px;border:1px solid var(--border);border-radius:5px;background:var(--bg-input);cursor:pointer;">
            <select class="r-select" id="asHlMode">
              <option value="word" ${as.narrationHighlightMode !== 'sentence' ? 'selected' : ''}>Word + Sentence Tint</option>
              <option value="sentence" ${as.narrationHighlightMode === 'sentence' ? 'selected' : ''}>Full Sentence</option>
            </select>
          </div>
          <div style="font-size:12.5px;padding:6px 12px;border-radius:8px;background:#fffdf8;color:#1f1629;font-family:Georgia,serif;">
            Preview: <mark class="narrate-hl-sentence">Once upon a <mark class="narrate-hl">midnight</mark> lantern glow…</mark>
          </div>
        </div>
      </div>

      <div class="audio-card">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <div class="prop-title" style="margin:0;">Chapter-Wise Background Music</div>
          <button class="btn-secondary" id="asAddCh">${icon('plus')} New Chapter</button>
        </div>
        <div class="audio-grid">
          ${state.book.chapters.map((ch) => {
            const count = state.book.pages.filter((p) => p.chapterId === ch.id).length;
            return `<div class="chapter-audio-card" data-chid="${ch.id}">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${ch.number ? `Chapter ${ch.number}: ` : ''}${escapeHtml(ch.title)}</strong>
                <span class="badge">${count} pages</span>
              </div>
              <div class="prop-field">
                <label>Ambient Preset</label>
                <select data-ch-preset="${ch.id}">
                  ${BGM_PRESETS.map((pr) => `<option value="${pr.id}" ${(ch.bgm?.type === 'preset' && ch.bgm?.presetId === pr.id) ? 'selected' : ''}>${pr.name} — ${pr.mood}</option>`).join('')}
                </select>
              </div>
              <div class="prop-row">
                <label>Volume (${Math.round((ch.bgm?.volume ?? 0.6) * 100)}%)</label>
                <input type="range" data-ch-vol="${ch.id}" min="0" max="1" step="0.05" value="${ch.bgm?.volume ?? 0.6}" style="accent-color:#7c3aed;">
              </div>
              ${ch.bgm?.type === 'file' && ch.bgm.dataUrl ? `<div class="muted" style="font-size:11px;">🎵 Custom Track: <strong>${escapeHtml(ch.bgm.name)}</strong></div>` : ''}
              <div style="display:flex;gap:6px;">
                <button class="mini-btn" data-ch-import="${ch.id}">${icon('music')} Import MP3/WAV</button>
                <button class="mini-btn accent" data-ch-play="${ch.id}">${icon('play')} Play / Crossfade</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  $('#asStopAll').onclick = () => { audio.stopNarration(); audio.stopBgm(0.6); };
  $('#asPreviewBook').onclick = () => setMode('viewer');
  $('#asAddCh').onclick = () => { addChapter(); renderAudioStudio(); };
  $('#asMasterVol').oninput = (e) => { as.bgmMasterVolume = Number(e.target.value); audio.applySettings(as); markDirty(false); renderAudioStudio(); };
  $('#asFade').oninput = (e) => { as.crossfadeSeconds = Number(e.target.value); audio.applySettings(as); markDirty(false); };
  $('#asVoice').onchange = (e) => { as.ttsVoice = e.target.value; markDirty(true); };
  $('#asRate').oninput = (e) => { as.ttsRate = Number(e.target.value); markDirty(false); };
  $('#asBgmEn').onchange = (e) => { as.bgmEnabled = e.target.checked; markDirty(true); };
  $('#asDuck').onchange = (e) => { as.duckWhileNarrating = e.target.checked; audio.applySettings(as); markDirty(true); };
  $('#asFlipSnd').onchange = (e) => { as.flipSoundEnabled = e.target.checked; markDirty(true); };
  $('#asAutoAdv').onchange = (e) => { as.autoAdvanceOnNarrationEnd = e.target.checked; markDirty(true); };
  $('#asHlEn').onchange = (e) => { setHighlightPref({ enabled: e.target.checked }); };
  $('#asHlColor').oninput = (e) => {
    setHighlightPref({ color: e.target.value, enabled: true });
    el.querySelectorAll('[data-as-hl]').forEach((sw) => sw.classList.toggle('active', sw.dataset.asHl === e.target.value.toLowerCase()));
  };
  $('#asHlMode').onchange = (e) => { setHighlightPref({ mode: e.target.value }); };
  el.querySelectorAll('[data-as-hl]').forEach((sw) => {
    sw.onclick = () => {
      setHighlightPref({ color: sw.dataset.asHl, enabled: true });
      renderAudioStudio();
      toast(`Narration highlight: ${sw.title}`, 'ok');
    };
  });

  el.querySelectorAll('[data-ch-preset]').forEach((sel) => {
    sel.onchange = () => {
      const ch = state.book.chapters.find((c) => c.id === sel.dataset.chPreset);
      const pr = BGM_PRESETS.find((x) => x.id === sel.value) || BGM_PRESETS[0];
      ch.bgm = { type: 'preset', presetId: pr.id, name: pr.name, volume: ch.bgm?.volume ?? 0.6, loop: true, dataUrl: '' };
      markDirty(true);
      renderAudioStudio();
    };
  });
  el.querySelectorAll('[data-ch-vol]').forEach((rng) => {
    rng.oninput = () => {
      const ch = state.book.chapters.find((c) => c.id === rng.dataset.chVol);
      ch.bgm.volume = Number(rng.value);
      if (audio.currentChapterId === ch.id && audio.currentDeck) audio.currentDeck.setVolume(ch.bgm.volume, 0.2);
      markDirty(false);
    };
  });
  el.querySelectorAll('[data-ch-import]').forEach((btn) => {
    btn.onclick = async () => {
      const ch = state.book.chapters.find((c) => c.id === btn.dataset.chImport);
      const f = await pickAudioFile(`Import BGM for ${ch.title}`);
      if (!f) return;
      ch.bgm = { type: 'file', presetId: 'none', name: f.name, volume: ch.bgm?.volume ?? 0.65, loop: true, dataUrl: f.dataUrl };
      markDirty(true);
      renderAudioStudio();
      toast(`Loaded ${f.name} for ${ch.title}`, 'ok');
    };
  });
  el.querySelectorAll('[data-ch-play]').forEach((btn) => {
    btn.onclick = () => {
      const ch = state.book.chapters.find((c) => c.id === btn.dataset.chPlay);
      audio.applySettings(as);
      audio.playChapterBgm(ch, true);
      toast(`Crossfading to: ${ch.bgm?.name || 'Silent'}`, 'info');
    };
  });
}

// ===== STATUS BAR =====
function updateStatusBar() {
  const stats = getBookStats(state.book);
  const pageMeta = computePaginationInfo(state.book);
  const m = pageMeta[state.activePageIndex] || pageMeta[0];
  $('#stPageInfo').textContent = `Page ${state.activePageIndex + 1} of ${stats.pages}${m?.displayNumber ? ` (${m.displayNumber})` : ''}`;
  $('#stSectionInfo').textContent = `Section: ${m?.section?.name || '—'} · ${m?.numberingFormat || 'arabic'}`;
  $('#stWords').textContent = `${stats.words.toLocaleString()} words`;
  $('#stReadTime').textContent = `~${stats.readingMins} min read`;
  $('#btnStatusSpread').classList.toggle('active', !!state.book.layout.spreadMode);
  $('#btnStatusGuides').classList.toggle('active', !!state.book.layout.showGuides);
  $('#zoomLabel').textContent = `${Math.round(state.zoom * 100)}%`;
}

function renderAll() {
  updateTitleAndBadge();
  renderRibbon();
  renderLeftPanel();
  renderCanvas();
  renderRightPanel();
  updateStatusBar();
}

// ===== INIT =====
async function init() {
  setTheme(state.theme);
  state.book = await loadAutosave();
  applyUserHighlightPrefs(state.book.audioSettings);

  // Populate top bar icons
  $('#btnNew').innerHTML = icon('filePlus');
  $('#btnOpen').innerHTML = icon('folder');
  $('#btnSave').innerHTML = icon('save');
  $('#btnUndo').innerHTML = icon('undo');
  $('#btnRedo').innerHTML = icon('redo');
  $('#modeEditor').innerHTML = `${icon('edit')} Write &amp; Layout`;
  $('#modeViewer').innerHTML = `${icon('bookOpen')} Story Flipbook`;
  $('#modeAudio').innerHTML = `${icon('headphones')} Audio &amp; BGM`;
  $('#btnFocus').innerHTML = icon('fullscreen');
  $('#btnQuickExport').innerHTML = `${icon('download')} Export`;

  // Wire top buttons
  $('#btnNew').onclick = openNewProjectModal;
  $('#btnOpen').onclick = () => openProject();
  $('#btnSave').onclick = () => saveProject(false);
  $('#btnUndo').onclick = undo;
  $('#btnRedo').onclick = redo;
  $('#btnTheme').onclick = cycleTheme;
  $('#btnFocus').onclick = () => document.body.classList.toggle('focus-mode');
  $('#btnQuickExport').onclick = openExportModal;
  $('#modalCloseBtn').onclick = closeModal;
  $('#modalBackdrop').onclick = (e) => { if (e.target === $('#modalBackdrop')) closeModal(); };

  document.querySelectorAll('.mode-tab').forEach((b) => b.onclick = () => setMode(b.dataset.mode));
  document.querySelectorAll('.ribbon-tab').forEach((b) => b.onclick = () => { state.ribbonTab = b.dataset.rtab; renderRibbon(); });
  document.querySelectorAll('.sidebar-left .panel-tab').forEach((b) => b.onclick = () => { state.leftTab = b.dataset.ltab; renderLeftPanel(); });
  document.querySelectorAll('.sidebar-right .panel-tab').forEach((b) => b.onclick = () => { state.rightTab = b.dataset.rtab; renderRightPanel(); });

  $('#btnToggleLeft').onclick = () => $('#sidebarLeft').classList.toggle('collapsed');
  $('#btnToggleRight').onclick = () => $('#sidebarRight').classList.toggle('collapsed');
  $('#btnStatusSpread').onclick = () => { state.book.layout.spreadMode = !state.book.layout.spreadMode; markDirty(false); renderRibbon(); renderCanvas(); updateStatusBar(); };
  $('#btnStatusGuides').onclick = () => { state.book.layout.showGuides = !state.book.layout.showGuides; markDirty(false); renderRibbon(); renderCanvas(); updateStatusBar(); };
  $('#zoomSlider').oninput = (e) => { state.zoom = Number(e.target.value) / 100; $('#spreadStack').style.transform = `scale(${state.zoom})`; updateStatusBar(); };

  // Audio Engine live UI callbacks
  audio.onBgmState = (st) => {
    const el = $('#stBgm');
    el.textContent = st.muted ? '♪ Muted' : (st.active ? `♪ ${st.label}` : '♪ Silent');
    el.classList.toggle('live', !st.muted && st.active);
    viewer?.syncBgmUI();
  };
  audio.onNarrationState = (st) => {
    if (state.mode === 'viewer') {
      viewer?.syncNarrationUI(st);
    } else if (state.mode === 'editor') {
      const as = state.book.audioSettings || {};
      if (st.playing && !st.paused && typeof st.charIndex === 'number' && st.charIndex >= 0) {
        editorHighlighter?.highlightAt(st.charIndex, st.charLength || 0, {
          enabled: as.narrationHighlightEnabled !== false,
          mode: as.narrationHighlightMode === 'sentence' ? 'sentence' : 'word'
        });
      } else if (!st.playing) {
        editorHighlighter?.clear();
      }
    }
  };
  if (window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => { if (state.mode === 'audio') renderAudioStudio(); };
  }

  // Electron native menu actions
  desktop?.onMenuAction?.(async (action, payload) => {
    switch (action) {
      case 'new': openNewProjectModal(); break;
      case 'open': openProject(); break;
      case 'open-path': openProject(payload); break;
      case 'save': saveProject(false); break;
      case 'save-as': saveProject(true); break;
      case 'save-and-quit': { const ok = await saveProject(false); if (ok) desktop.forceQuit(); break; }
      case 'export-pdf': exportPDF(); break;
      case 'export-html': exportStandaloneHTML(); break;
      case 'export-doc': exportWordDoc(); break;
      case 'export-md': exportMarkdown(); break;
      case 'undo': undo(); break;
      case 'redo': redo(); break;
      case 'find': openFindReplaceModal(); break;
      case 'mode-editor': setMode('editor'); break;
      case 'mode-viewer': setMode('viewer'); break;
      case 'mode-audio': setMode('audio'); break;
      case 'toggle-spread': $('#btnStatusSpread').click(); break;
      case 'toggle-guides': $('#btnStatusGuides').click(); break;
      case 'toggle-focus': document.body.classList.toggle('focus-mode'); break;
      case 'add-page': addPage(state.activePageIndex); break;
      case 'add-chapter': addChapter(); break;
      case 'insert-image': {
        const img = await pickImageFile();
        if (img) insertHtmlAtCursor(`<img src="${img.dataUrl}" alt="${escapeHtml(img.name)}" style="max-width:90%;border-radius:8px;">`);
        break;
      }
      case 'insert-page-num': insertHtmlAtCursor(`<span>${computePaginationInfo(state.book)[state.activePageIndex]?.displayNumber || (state.activePageIndex + 1)}</span>`); break;
      case 'edit-hf': state.rightTab = 'hf'; $('#sidebarRight').classList.remove('collapsed'); renderRightPanel(); break;
      case 'book-setup': openBookSetupModal(); break;
      case 'toggle-narration': if (state.mode === 'viewer') viewer?.toggleNarration(); break;
      case 'toggle-bgm-mute': audio.setMuted(!audio.bgmMuted); break;
      case 'shortcuts': openShortcutsModal(); break;
    }
  });

  // Global keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (state.mode === 'viewer') {
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); viewer?.next(); }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); viewer?.prev(); }
      if (e.key === 'Escape') setMode('editor');
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(e.shiftKey); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); openFindReplaceModal(); }
    else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); addPage(state.activePageIndex); }
    else if (e.key === 'F5') { e.preventDefault(); setMode('viewer'); }
    else if (e.key === 'F11') { e.preventDefault(); document.body.classList.toggle('focus-mode'); }
    else if (e.key === 'Escape') { closeModal(); if (state.selectedObjId) { state.selectedObjId = null; renderCanvas(); renderRightPanel(); } }
    else if (state.mode === 'editor' && state.selectedObjId && !/^(INPUT|TEXTAREA|SELECT)$/i.test(document.activeElement?.tagName) && !document.activeElement?.isContentEditable) {
      const sel = getSelectedObj();
      if (!sel || sel.locked) return;
      const step = e.shiftKey ? 0.5 : 1.5;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelectedObj(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); sel.x = Math.round((sel.x - step) * 10) / 10; markDirty(false); renderCanvas(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); sel.x = Math.round((sel.x + step) * 10) / 10; markDirty(false); renderCanvas(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel.y = Math.round((sel.y - step) * 10) / 10; markDirty(false); renderCanvas(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); sel.y = Math.round((sel.y + step) * 10) / 10; markDirty(false); renderCanvas(); }
    }
  });

  renderAll();
  toast(desktop ? 'SeOtes Studio Windows App Ready!' : 'SeOtes Studio Ready!', 'ok');
}

init();
