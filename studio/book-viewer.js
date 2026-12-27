import { icon } from './icons.js';
import {
  computePaginationInfo,
  getEffectiveHeaderFooter,
  getPageDimensionsMm,
  escapeHtml,
  stripHtml
} from './state.js';
import {
  HIGHLIGHT_SWATCHES,
  DEFAULT_HIGHLIGHT_COLOR,
  NarrationHighlighter,
  applyHighlightThemeVars,
  saveHighlightPrefs
} from './narrate-highlight.js';
import { renderPageObjectsLayerHtml } from './objects.js';

export class BookViewer {
  constructor(rootEl, { getBook, audio, onClose, onHighlightChange, toast }) {
    this.root = rootEl;
    this.getBook = getBook;
    this.audio = audio;
    this.onClose = onClose;
    this.onHighlightChange = onHighlightChange || (() => {});
    this.toast = toast;
    this.spreadMode = true;
    this.index = 0; // current spread index (spreadMode) or page index (single)
    this.zoom = 1.0;
    this.bookmarks = new Set();
    this.tocOpen = false;
    this.autoPlay = false;
    this.highlighter = null;
    this._renderShell();
  }

  _renderShell() {
    this.root.innerHTML = `
      <div class="viewer-topbar">
        <div style="display:flex;align-items:center;gap:10px;">
          <button class="top-btn" id="vwTocBtn" title="Table of Contents">${icon('list')} Chapters</button>
          <div class="viewer-title">
            <strong id="vwBookTitle">Story Book</strong>
            <span id="vwSubInfo">Spread View</span>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <button class="top-btn" id="vwBookmarkBtn" title="Bookmark current page">${icon('bookmark')}</button>
          <button class="top-btn" id="vwLayoutToggle" title="Toggle Single / Dual Spread">${icon('spread')} Spread</button>
          <button class="top-btn" id="vwZoomOut" title="Zoom Out">−</button>
          <span id="vwZoomLabel" style="font-size:11px;min-width:40px;text-align:center;">100%</span>
          <button class="top-btn" id="vwZoomIn" title="Zoom In">+</button>
          <button class="top-btn" id="vwFullscreen" title="Fullscreen">${icon('maximize')}</button>
          <button class="top-btn primary" id="vwCloseBtn">${icon('edit')} Back to Editor</button>
        </div>
      </div>

      <div class="viewer-toc-drawer" id="vwTocDrawer">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <strong style="font-size:13.5px;">Chapters &amp; Bookmarks</strong>
          <button class="top-btn" id="vwTocClose">${icon('x')}</button>
        </div>
        <div id="vwTocList" style="flex:1;overflow-y:auto;"></div>
      </div>

      <div class="viewer-stage" id="vwStage">
        <button class="viewer-arrow prev" id="vwPrev" title="Previous Page (←)">${icon('prev')}</button>
        <div class="flip-book-wrap" id="vwBookWrap">
          <div class="flip-book" id="vwBook"></div>
        </div>
        <button class="viewer-arrow next" id="vwNext" title="Next Page (→)">${icon('next')}</button>
      </div>

      <div class="viewer-dock">
        <button class="dock-btn play-main" id="vwPlayNarrate" title="Play / Pause Narration">${icon('play')}</button>
        <button class="dock-btn" id="vwStopNarrate" title="Stop Narration">${icon('stop')}</button>
        <div class="hl-color-trigger">
          <button class="dock-btn" id="vwHlBtn" title="Narration Highlight Color"><span class="hl-dot" id="vwHlDot"></span></button>
          <div class="hl-popover" id="vwHlPopover">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <strong style="font-size:11.5px;">Narration Highlight</strong>
              <label style="display:flex;align-items:center;gap:4px;font-size:11px;cursor:pointer;">
                <input type="checkbox" id="vwHlEnabled" checked> On
              </label>
            </div>
            <div class="hl-swatch-row" id="vwHlSwatches">
              ${HIGHLIGHT_SWATCHES.map((sw) => `<button type="button" class="hl-swatch" data-hl-hex="${sw.hex}" title="${sw.name}" style="background:${sw.hex};"></button>`).join('')}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label style="font-size:11px;color:#cbbfe6;">Custom Color</label>
              <input type="color" id="vwHlCustom" value="${DEFAULT_HIGHLIGHT_COLOR}" style="width:42px;height:24px;border:1px solid rgba(255,255,255,0.2);border-radius:5px;background:transparent;cursor:pointer;">
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label style="font-size:11px;color:#cbbfe6;">Style</label>
              <select id="vwHlMode" style="background:#14111d;color:#fff;border:1px solid rgba(255,255,255,0.18);border-radius:5px;padding:3px 6px;font-size:11px;">
                <option value="word">Word + Sentence Tint</option>
                <option value="sentence">Full Sentence</option>
              </select>
            </div>
          </div>
        </div>
        <div class="dock-info">
          <strong id="vwNarrateLabel">Ready to Read</strong>
          <span id="vwNarrateProgress">Auto-turns pages</span>
        </div>
        <div class="dock-sep"></div>
        <div class="eq-bars" id="vwEqBars"><i></i><i></i><i></i></div>
        <button class="dock-btn" id="vwBgmMute" title="Mute / Unmute Chapter BGM">${icon('volume')}</button>
        <div class="dock-info">
          <strong id="vwBgmLabel">Silent</strong>
          <span id="vwBgmChapter">Chapter BGM</span>
        </div>
        <input type="range" id="vwBgmVol" min="0" max="1" step="0.02" style="width:74px;accent-color:#a855f7;" title="BGM Volume">
        <div class="dock-sep"></div>
        <span id="vwPageCounter" style="font-size:11.5px;min-width:68px;text-align:center;color:#fde68a;font-weight:600;">Cover</span>
        <input type="range" id="vwScrubber" min="0" max="0" value="0" style="width:110px;accent-color:#ec4899;" title="Jump to Spread / Page">
      </div>
    `;

    this.root.querySelector('#vwCloseBtn').onclick = () => this.onClose();
    this.root.querySelector('#vwPrev').onclick = () => this.prev();
    this.root.querySelector('#vwNext').onclick = () => this.next();
    this.root.querySelector('#vwTocBtn').onclick = () => this.toggleToc();
    this.root.querySelector('#vwTocClose').onclick = () => this.toggleToc(false);
    this.root.querySelector('#vwBookmarkBtn').onclick = () => this.toggleBookmark();
    this.root.querySelector('#vwLayoutToggle').onclick = () => this.toggleLayout();
    this.root.querySelector('#vwZoomIn').onclick = () => { this.zoom = Math.min(1.5, this.zoom + 0.1); this.applyZoom(); };
    this.root.querySelector('#vwZoomOut').onclick = () => { this.zoom = Math.max(0.65, this.zoom - 0.1); this.applyZoom(); };
    this.root.querySelector('#vwFullscreen').onclick = () => this.toggleFullscreen();
    this.root.querySelector('#vwPlayNarrate').onclick = () => this.toggleNarration();
    this.root.querySelector('#vwStopNarrate').onclick = () => { this.autoPlay = false; this.audio.stopNarration(); };
    this.root.querySelector('#vwBgmMute').onclick = () => {
      this.audio.setMuted(!this.audio.bgmMuted);
      this.syncBgmUI();
    };
    this.root.querySelector('#vwBgmVol').oninput = (e) => {
      const book = this.getBook();
      book.audioSettings.bgmMasterVolume = Number(e.target.value);
      this.audio.applySettings(book.audioSettings);
    };
    this.root.querySelector('#vwScrubber').oninput = (e) => {
      this.goToIndex(Number(e.target.value), false);
    };

    // Highlight color popover wiring
    const hlBtn = this.root.querySelector('#vwHlBtn');
    const hlPop = this.root.querySelector('#vwHlPopover');
    hlBtn.onclick = (e) => {
      e.stopPropagation();
      this._syncHighlightControls();
      hlPop.classList.toggle('open');
    };
    hlPop.onclick = (e) => e.stopPropagation();
    document.addEventListener('click', () => hlPop.classList.remove('open'));

    const updateHl = (patch) => {
      const book = this.getBook();
      const as = book.audioSettings;
      if (typeof patch.enabled === 'boolean') as.narrationHighlightEnabled = patch.enabled;
      if (patch.color) as.narrationHighlightColor = patch.color;
      if (patch.mode) as.narrationHighlightMode = patch.mode;
      applyHighlightThemeVars(as.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR);
      saveHighlightPrefs({
        color: as.narrationHighlightColor,
        enabled: as.narrationHighlightEnabled,
        mode: as.narrationHighlightMode
      });
      this._syncHighlightControls();
      if (as.narrationHighlightEnabled === false) this.highlighter?.clear();
      this.onHighlightChange();
    };
    this.root.querySelector('#vwHlEnabled').onchange = (e) => updateHl({ enabled: e.target.checked });
    this.root.querySelector('#vwHlCustom').oninput = (e) => updateHl({ color: e.target.value });
    this.root.querySelector('#vwHlMode').onchange = (e) => updateHl({ mode: e.target.value });
    this.root.querySelectorAll('#vwHlSwatches .hl-swatch').forEach((sw) => {
      sw.onclick = () => updateHl({ color: sw.dataset.hlHex, enabled: true });
    });

    window.addEventListener('resize', () => {
      if (this.root.classList.contains('active')) this.render();
    });
  }

  open(startPageIndex = 0) {
    const book = this.getBook();
    this.audio.applySettings(book.audioSettings);
    if (this.spreadMode) {
      this.index = startPageIndex <= 0 ? 0 : 1 + Math.floor((startPageIndex - 1) / 2);
    } else {
      this.index = Math.max(0, Math.min(book.pages.length - 1, startPageIndex));
    }
    this.root.querySelector('#vwBgmVol').value = book.audioSettings.bgmMasterVolume ?? 0.35;
    this._syncHighlightControls();
    this.render();
    this.renderToc();
    this.syncBgmUI();
    this.syncAudioForCurrent();
  }

  _syncHighlightControls() {
    const as = this.getBook().audioSettings || {};
    const color = (as.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR).toLowerCase();
    const enabled = as.narrationHighlightEnabled !== false;
    const mode = as.narrationHighlightMode === 'sentence' ? 'sentence' : 'word';
    applyHighlightThemeVars(color);
    const dot = this.root.querySelector('#vwHlDot');
    if (dot) dot.style.background = enabled ? color : 'transparent';
    const chk = this.root.querySelector('#vwHlEnabled');
    if (chk) chk.checked = enabled;
    const inp = this.root.querySelector('#vwHlCustom');
    if (inp) inp.value = color;
    const sel = this.root.querySelector('#vwHlMode');
    if (sel) sel.value = mode;
    this.root.querySelectorAll('#vwHlSwatches .hl-swatch').forEach((sw) => {
      sw.classList.toggle('active', sw.dataset.hlHex.toLowerCase() === color);
    });
  }

  close() {
    this.autoPlay = false;
    this.highlighter?.clear();
    this.highlighter = null;
    this.audio.stopNarration();
    this.audio.stopBgm(0.6);
  }

  getTotalSteps() {
    const n = this.getBook().pages.length;
    if (!this.spreadMode) return Math.max(1, n);
    return 1 + Math.ceil(Math.max(0, n - 1) / 2);
  }

  getVisiblePageIndices(stepIdx = this.index) {
    const n = this.getBook().pages.length;
    if (!this.spreadMode) {
      return { left: -1, right: Math.max(0, Math.min(n - 1, stepIdx)) };
    }
    if (stepIdx <= 0) return { left: -1, right: 0 };
    const left = 1 + (stepIdx - 1) * 2;
    const right = left + 1 < n ? left + 1 : -1;
    return { left, right };
  }

  toggleLayout() {
    const vis = this.getVisiblePageIndices();
    const anchor = vis.left >= 0 ? vis.left : vis.right;
    this.spreadMode = !this.spreadMode;
    this.root.querySelector('#vwLayoutToggle').innerHTML = this.spreadMode
      ? `${icon('spread')} Spread`
      : `${icon('singlePage')} Single`;
    if (this.spreadMode) {
      this.index = anchor <= 0 ? 0 : 1 + Math.floor((anchor - 1) / 2);
    } else {
      this.index = Math.max(0, anchor);
    }
    this.render();
  }

  toggleToc(force) {
    this.tocOpen = typeof force === 'boolean' ? force : !this.tocOpen;
    this.root.querySelector('#vwTocDrawer').classList.toggle('open', this.tocOpen);
    if (this.tocOpen) this.renderToc();
  }

  toggleBookmark() {
    const vis = this.getVisiblePageIndices();
    const key = vis.left >= 0 ? vis.left : vis.right;
    if (this.bookmarks.has(key)) {
      this.bookmarks.delete(key);
      this.toast('Bookmark removed', 'info');
    } else {
      this.bookmarks.add(key);
      this.toast(`Bookmarked page ${key + 1}`, 'ok');
    }
    this.renderToc();
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  applyZoom() {
    this.root.querySelector('#vwBookWrap').style.transform = `scale(${this.zoom})`;
    this.root.querySelector('#vwZoomLabel').textContent = `${Math.round(this.zoom * 100)}%`;
  }

  prev() {
    if (this.index <= 0) return;
    this.goToIndex(this.index - 1, true, 'backward');
  }

  next(fromAutoAdvance = false) {
    if (this.index >= this.getTotalSteps() - 1) {
      if (fromAutoAdvance) {
        this.autoPlay = false;
        this.toast('Reached the end of the story book.', 'ok');
      }
      return;
    }
    this.goToIndex(this.index + 1, true, 'forward', fromAutoAdvance);
  }

  goToPage(pageIdx) {
    const targetStep = this.spreadMode
      ? (pageIdx <= 0 ? 0 : 1 + Math.floor((pageIdx - 1) / 2))
      : pageIdx;
    this.goToIndex(targetStep, true, targetStep >= this.index ? 'forward' : 'backward');
    this.toggleToc(false);
  }

  goToIndex(newStep, animate = true, direction = 'forward', keepAutoPlay = false) {
    const clamped = Math.max(0, Math.min(this.getTotalSteps() - 1, newStep));
    if (clamped === this.index) return;

    const book = this.getBook();
    this.highlighter?.clear();
    if (!keepAutoPlay) this.audio.stopNarration();
    this.audio.playFlipSound(book.audioSettings.flipSoundEnabled !== false);

    const prevVis = this.getVisiblePageIndices(this.index);
    const nextVis = this.getVisiblePageIndices(clamped);

    this.index = clamped;
    this.render(animate ? { direction, prevVis, nextVis } : null);
    this.syncAudioForCurrent();

    if (keepAutoPlay && this.autoPlay && book.audioSettings.autoAdvanceOnNarrationEnd) {
      setTimeout(() => this.startNarrationCurrent(), 450);
    }
  }

  syncAudioForCurrent() {
    const book = this.getBook();
    if (!book.audioSettings.bgmEnabled) {
      this.audio.stopBgm(0.6);
      this.syncBgmUI();
      return;
    }
    const vis = this.getVisiblePageIndices();
    const pIdx = vis.left >= 0 ? vis.left : vis.right;
    const page = book.pages[pIdx];
    const chapter = book.chapters.find((c) => c.id === page?.chapterId) || book.chapters[0];
    this.audio.playChapterBgm(chapter);
    this.syncBgmUI(chapter);
  }

  syncBgmUI(chapter) {
    const book = this.getBook();
    const vis = this.getVisiblePageIndices();
    const pIdx = vis.left >= 0 ? vis.left : vis.right;
    const page = book.pages[pIdx];
    const ch = chapter || book.chapters.find((c) => c.id === page?.chapterId);
    const lbl = this.audio.bgmMuted ? 'Muted' : (this.audio.activeBgmLabel || 'Silent');
    this.root.querySelector('#vwBgmLabel').textContent = lbl;
    this.root.querySelector('#vwBgmChapter').textContent = ch?.title ? `Ch: ${ch.title}` : 'Chapter BGM';
    this.root.querySelector('#vwBgmMute').innerHTML = this.audio.bgmMuted ? icon('mute') : icon('volume');
    const active = !this.audio.bgmMuted && this.audio.currentDeck;
    this.root.querySelector('#vwEqBars').classList.toggle('playing', !!active);
  }

  syncNarrationUI(st) {
    const playBtn = this.root.querySelector('#vwPlayNarrate');
    const lbl = this.root.querySelector('#vwNarrateLabel');
    const prog = this.root.querySelector('#vwNarrateProgress');
    const as = this.getBook().audioSettings || {};

    if (st.playing && !st.paused) {
      playBtn.innerHTML = icon('pause');
      lbl.textContent = st.mode === 'audio' ? (st.label || 'Audio Narration') : 'Reading Aloud (TTS)';
      prog.textContent = st.progress ? `${Math.round(st.progress * 100)}% complete` : 'Playing…';
      if (this.highlighter && typeof st.charIndex === 'number' && st.charIndex >= 0) {
        this.highlighter.highlightAt(st.charIndex, st.charLength || 0, {
          enabled: as.narrationHighlightEnabled !== false,
          mode: as.narrationHighlightMode === 'sentence' ? 'sentence' : 'word'
        });
      }
    } else if (st.playing && st.paused) {
      playBtn.innerHTML = icon('play');
      lbl.textContent = 'Paused';
      prog.textContent = 'Click play to resume';
    } else {
      playBtn.innerHTML = icon('play');
      lbl.textContent = 'Ready to Read';
      prog.textContent = 'Auto-turns pages';
      this.highlighter?.clear();
    }
  }

  toggleNarration() {
    if (this.audio.isNarrating) {
      if (this.audio.ttsPaused || this.audio.narrationAudio?.paused) {
        this.audio.resumeNarration();
      } else {
        this.audio.pauseNarration();
      }
      return;
    }
    this.autoPlay = true;
    this.startNarrationCurrent();
  }

  startNarrationCurrent() {
    const book = this.getBook();
    const vis = this.getVisiblePageIndices();
    const leftP = vis.left >= 0 ? book.pages[vis.left] : null;
    const rightP = vis.right >= 0 ? book.pages[vis.right] : null;

    // If a visible page has custom recorded audio, play that page; otherwise combine spread text for smooth storytelling
    const audioPage = (leftP?.narration?.mode === 'audio' && leftP.narration.audioDataUrl)
      ? leftP
      : ((rightP?.narration?.mode === 'audio' && rightP.narration.audioDataUrl) ? rightP : null);

    const primaryPage = audioPage || leftP || rightP;
    if (!primaryPage) return;

    // Attach live highlighter directly to visible .page-body DOM nodes
    this.highlighter?.clear();
    const bodyEls = [...this.root.querySelectorAll('#vwBook > .flip-slot .page-body')];
    this.highlighter = bodyEls.length ? new NarrationHighlighter(bodyEls) : null;
    applyHighlightThemeVars(book.audioSettings.narrationHighlightColor || DEFAULT_HIGHLIGHT_COLOR);

    const domText = this.highlighter ? this.highlighter.getText() : '';
    const fallbackText = domText.trim() ? domText : [
      leftP ? ((leftP.narration?.script || '').trim() || stripHtml(leftP.html)) : '',
      rightP ? ((rightP.narration?.script || '').trim() || stripHtml(rightP.html)) : ''
    ].filter(Boolean).join('. ');

    const started = this.audio.speakPage(
      primaryPage,
      fallbackText,
      book.audioSettings,
      () => {
        this.highlighter?.clear();
        if (this.autoPlay && book.audioSettings.autoAdvanceOnNarrationEnd) {
          this.next(true);
        }
      }
    );
    if (!started) {
      this.highlighter?.clear();
      this.toast('No readable text or narration audio on this page.', 'info');
    }
  }

  _buildPageMarkup(book, pageMeta, pageIdx, slotClass, widthPx, heightPx) {
    if (pageIdx < 0 || pageIdx >= book.pages.length) {
      return `<div class="flip-slot ${slotClass} empty-endpaper" style="width:${widthPx}px;height:${heightPx}px;align-items:center;justify-content:center;color:rgba(255,255,255,0.22);font-size:10pt;letter-spacing:0.2em;text-transform:uppercase;">SeOtes</div>`;
    }
    const page = book.pages[pageIdx];
    const meta = pageMeta[pageIdx];
    const hfCfg = book.headerFooter;
    const hf = getEffectiveHeaderFooter(book, meta);
    const scale = widthPx / 560; // normalize typography relative to A5 editing width
    const m = book.layout.margins || { top: 20, bottom: 20, left: 18, right: 18, inner: 22, outer: 16 };
    const padT = Math.round((m.top ?? 20) * 3.1 * scale);
    const padB = Math.round((m.bottom ?? 20) * 3.1 * scale);
    const padL = Math.round(((book.layout.mirrorMargins ? (meta.isOdd ? m.inner : m.outer) : m.left) ?? 18) * 3.1 * scale);
    const padR = Math.round(((book.layout.mirrorMargins ? (meta.isOdd ? m.outer : m.inner) : m.right) ?? 18) * 3.1 * scale);
    const bg = page.backgroundColor || book.layout.paperColor || '#fffdf8';
    const fg = page.textColor || '#1f1629';
    const colsClass = page.columns === 2 ? 'cols-2' : (page.columns === 3 ? 'cols-3' : '');
    const dropClass = page.dropCap ? 'drop-cap' : '';
    const borderClass = page.borderStyle && page.borderStyle !== 'none' ? `border-${page.borderStyle}` : '';

    const headerHtml = hf.header ? `
      <div class="page-header ${hfCfg.showRuleLine ? 'ruled' : ''}" style="font-family:${hfCfg.fontFamily};font-size:${Math.max(7, hfCfg.fontSizePt * scale * 1.1)}pt;color:${hfCfg.color};cursor:default;">
        <span class="hf-slot">${escapeHtml(hf.header.left)}</span>
        <span class="hf-slot center">${escapeHtml(hf.header.center)}</span>
        <span class="hf-slot right">${escapeHtml(hf.header.right)}</span>
      </div>` : '';

    const footerHtml = hf.footer ? `
      <div class="page-footer ${hfCfg.showRuleLine ? 'ruled' : ''}" style="font-family:${hfCfg.fontFamily};font-size:${Math.max(7, hfCfg.fontSizePt * scale * 1.1)}pt;color:${hfCfg.color};cursor:default;">
        <span class="hf-slot">${escapeHtml(hf.footer.left)}</span>
        <span class="hf-slot center">${escapeHtml(hf.footer.center)}</span>
        <span class="hf-slot right">${escapeHtml(hf.footer.right)}</span>
      </div>` : '';

    return `<div class="flip-slot ${slotClass} ${borderClass}" style="width:${widthPx}px;height:${heightPx}px;background:${bg};color:${fg};padding:${padT}px ${padR}px ${padB}px ${padL}px;">
      <div class="page-inner-frame"></div>
      ${headerHtml}
      <div class="page-body ${colsClass} ${dropClass}" style="font-family:${book.layout.defaultFont};font-size:${(book.layout.defaultFontSizePt * Math.max(0.7, scale * 0.94)).toFixed(2)}pt;line-height:${book.layout.defaultLineHeight};pointer-events:none;">
        ${page.html || ''}
      </div>
      ${renderPageObjectsLayerHtml(page, { interactive: false })}
      ${footerHtml}
    </div>`;
  }

  render(flipAnim = null) {
    const book = this.getBook();
    const pageMeta = computePaginationInfo(book);
    const dims = getPageDimensionsMm(book.layout);
    const ratio = dims.widthMm / dims.heightMm;

    const stage = this.root.querySelector('#vwStage');
    const availH = Math.max(300, (stage.clientHeight || window.innerHeight - 170) - 34);
    const availW = Math.max(360, (stage.clientWidth || window.innerWidth - 120) - 150);

    let ph = Math.min(availH, 680);
    let pw = Math.round(ph * ratio);
    const maxW = this.spreadMode ? availW / 2 : availW;
    if (pw > maxW) {
      pw = Math.floor(maxW);
      ph = Math.round(pw / ratio);
    }

    const vis = this.getVisiblePageIndices();
    const bookEl = this.root.querySelector('#vwBook');
    bookEl.innerHTML = this.spreadMode
      ? `${this._buildPageMarkup(book, pageMeta, vis.left, 'left', pw, ph)}${this._buildPageMarkup(book, pageMeta, vis.right, 'right', pw, ph)}<div class="spine-shadow"></div>`
      : this._buildPageMarkup(book, pageMeta, vis.right, 'single', pw, ph);

    // 3D Turning Leaf Animation!
    if (flipAnim && this.spreadMode) {
      const leaf = document.createElement('div');
      leaf.className = `flip-leaf ${flipAnim.direction}`;
      const frontIdx = flipAnim.direction === 'forward' ? flipAnim.prevVis.right : flipAnim.prevVis.left;
      const backIdx = flipAnim.direction === 'forward' ? flipAnim.nextVis.left : flipAnim.nextVis.right;
      leaf.innerHTML = `
        <div class="face front">${this._buildPageMarkup(book, pageMeta, frontIdx, flipAnim.direction === 'forward' ? 'right' : 'left', pw, ph)}</div>
        <div class="face back">${this._buildPageMarkup(book, pageMeta, backIdx, flipAnim.direction === 'forward' ? 'left' : 'right', pw, ph)}</div>
      `;
      bookEl.appendChild(leaf);
      setTimeout(() => { try { leaf.remove(); } catch {} }, 760);
    } else if (flipAnim && !this.spreadMode) {
      const leaf = document.createElement('div');
      leaf.className = 'flip-leaf single-mode';
      leaf.innerHTML = `<div class="face front">${this._buildPageMarkup(book, pageMeta, flipAnim.prevVis.right, 'single', pw, ph)}</div>`;
      bookEl.appendChild(leaf);
      setTimeout(() => { try { leaf.remove(); } catch {} }, 580);
    }

    // Header & status info
    this.root.querySelector('#vwBookTitle').textContent = book.metadata.title || 'Story Book';
    const totalSteps = this.getTotalSteps();
    const activePageIdx = vis.left >= 0 ? vis.left : vis.right;
    const activeMeta = pageMeta[activePageIdx];
    this.root.querySelector('#vwSubInfo').textContent = `${this.spreadMode ? 'Spread View' : 'Single Page'} · ${activeMeta?.chapter?.title || book.metadata.author || ''}`;

    const counter = this.spreadMode
      ? (this.index === 0 ? 'Cover' : `Pages ${vis.left + 1}${vis.right >= 0 ? '–' + (vis.right + 1) : ''} / ${book.pages.length}`)
      : `Page ${vis.right + 1} / ${book.pages.length}`;
    this.root.querySelector('#vwPageCounter').textContent = counter;

    const scrubber = this.root.querySelector('#vwScrubber');
    scrubber.max = Math.max(0, totalSteps - 1);
    scrubber.value = this.index;

    this.root.querySelector('#vwPrev').disabled = this.index <= 0;
    this.root.querySelector('#vwNext').disabled = this.index >= totalSteps - 1;
    this.applyZoom();
  }

  renderToc() {
    const book = this.getBook();
    const list = this.root.querySelector('#vwTocList');
    const items = [];
    const seenCh = new Set();
    book.pages.forEach((p, i) => {
      if (p.kind === 'cover') {
        items.push(`<div class="toc-item" data-pg="${i}"><strong>Cover</strong><small>Page ${i + 1}</small></div>`);
      } else if (p.isChapterStart && !seenCh.has(p.chapterId)) {
        seenCh.add(p.chapterId);
        const ch = book.chapters.find((c) => c.id === p.chapterId);
        if (ch) {
          const bgmTxt = ch.bgm?.presetId !== 'none' || ch.bgm?.dataUrl ? `♪ ${ch.bgm.name || 'BGM'}` : 'Silent';
          items.push(`<div class="toc-item" data-pg="${i}"><strong>${escapeHtml(ch.number ? `Ch ${ch.number}: ${ch.title}` : ch.title)}</strong><small>Page ${i + 1} · ${escapeHtml(bgmTxt)}</small></div>`);
        }
      }
    });
    if (this.bookmarks.size) {
      items.push(`<div style="margin:12px 0 6px;font-size:10px;text-transform:uppercase;letter-spacing:0.1em;color:#f9a8d4;">Bookmarks</div>`);
      [...this.bookmarks].sort((a, b) => a - b).forEach((pg) => {
        items.push(`<div class="toc-item" data-pg="${pg}"><strong>🔖 Bookmark — Page ${pg + 1}</strong></div>`);
      });
    }
    list.innerHTML = items.join('') || '<p class="muted">No chapters yet.</p>';
    list.querySelectorAll('.toc-item').forEach((el) => {
      el.onclick = () => this.goToPage(Number(el.dataset.pg));
    });
  }
}
