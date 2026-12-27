// Built-in SVG storybook illustrations (crisp, offline, print-ready)
const SVG_COVER = `<svg viewBox="0 0 420 260" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:340px;height:auto;border-radius:14px;display:block;margin:14px auto;">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1e1038"/>
      <stop offset="55%" stop-color="#5b21b6"/>
      <stop offset="100%" stop-color="#ec4899"/>
    </linearGradient>
    <radialGradient id="moon" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fef3c7"/>
      <stop offset="70%" stop-color="#fcd34d"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="420" height="260" rx="14" fill="url(#sky)"/>
  <circle cx="315" cy="70" r="56" fill="url(#moon)" opacity="0.5"/>
  <circle cx="315" cy="70" r="30" fill="#fef3c7"/>
  <g fill="#fff" opacity="0.8">
    <circle cx="60" cy="40" r="1.8"/><circle cx="110" cy="65" r="1.2"/><circle cx="170" cy="30" r="2"/>
    <circle cx="220" cy="80" r="1.4"/><circle cx="80" cy="110" r="1.2"/><circle cx="260" cy="42" r="1.5"/>
    <circle cx="370" cy="105" r="1.8"/><circle cx="42" cy="86" r="1.5"/>
  </g>
  <!-- Distant hills -->
  <path d="M0 190 Q110 130 220 185 T420 175 L420 260 L0 260 Z" fill="#2e1065" opacity="0.85"/>
  <path d="M0 212 Q140 165 270 208 T420 196 L420 260 L0 260 Z" fill="#170a2e"/>
  <!-- Clockwork Gears -->
  <g transform="translate(105,180)" fill="#f59e0b" opacity="0.32">
    <circle r="28" fill="none" stroke="#f59e0b" stroke-width="6" stroke-dasharray="10 7"/>
    <circle r="13"/>
    <circle r="6" fill="#2e1065"/>
  </g>
  <g transform="translate(330,192)" fill="#f472b6" opacity="0.28">
    <circle r="22" fill="none" stroke="#f472b6" stroke-width="5" stroke-dasharray="8 6"/>
    <circle r="10"/>
  </g>
  <!-- Stylized split-colored SeOtes Cat silhouette -->
  <g transform="translate(210,165)">
    <path d="M-38 -20 L-44 -58 L-12 -38 Q0 -42 12 -38 L44 -58 L38 -20 Q46 18 0 38 Q-46 18 -38 -20 Z" fill="#18121f" stroke="#fbbf24" stroke-width="2.5"/>
    <path d="M0 -40 Q12 -42 12 -38 L44 -58 L38 -20 Q46 18 0 38 Z" fill="#f59e0b" opacity="0.92"/>
    <ellipse cx="-16" cy="-8" rx="8" ry="10" fill="#fbbf24"/>
    <ellipse cx="16" cy="-8" rx="8" ry="10" fill="#18121f"/>
    <ellipse cx="-16" cy="-8" rx="3" ry="6" fill="#18121f"/>
    <ellipse cx="16" cy="-8" rx="3" ry="6" fill="#fef3c7"/>
    <path d="M-5 8 Q0 14 5 8" fill="none" stroke="#fef3c7" stroke-width="2.2" stroke-linecap="round"/>
    <line x1="-28" y1="4" x2="-52" y2="0" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="-28" y1="11" x2="-50" y2="15" stroke="#fef3c7" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="28" y1="4" x2="52" y2="0" stroke="#18121f" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="28" y1="11" x2="50" y2="15" stroke="#18121f" stroke-width="1.6" stroke-linecap="round"/>
  </g>
</svg>`;

const SVG_CH1 = `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:10px;display:block;margin:10px auto;">
  <defs>
    <linearGradient id="ch1bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e293b"/>
      <stop offset="100%" stop-color="#4c1d95"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fde68a" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="420" height="180" rx="10" fill="url(#ch1bg)"/>
  <path d="M0 140 Q100 115 210 135 T420 128 L420 180 L0 180 Z" fill="#0f172a"/>
  <rect x="64" y="54" width="38" height="86" fill="#312e81" rx="2"/>
  <rect x="112" y="70" width="44" height="70" fill="#1e1b4b" rx="2"/>
  <rect x="260" y="60" width="46" height="80" fill="#312e81" rx="2"/>
  <rect x="316" y="42" width="42" height="98" fill="#1e1b4b" rx="2"/>
  <!-- Lantern -->
  <circle cx="210" cy="84" r="52" fill="url(#glow)"/>
  <line x1="210" y1="0" x2="210" y2="58" stroke="#94a3b8" stroke-width="2"/>
  <rect x="196" y="58" width="28" height="36" rx="8" fill="#fef3c7" stroke="#f59e0b" stroke-width="3"/>
  <circle cx="210" cy="76" r="8" fill="#f59e0b"/>
  <!-- Lit windows -->
  <rect x="76" y="68" width="12" height="16" fill="#fde68a" rx="1"/>
  <rect x="128" y="88" width="10" height="14" fill="#fbcfe8" rx="1"/>
  <rect x="276" y="78" width="12" height="16" fill="#fde68a" rx="1"/>
  <rect x="330" y="62" width="12" height="16" fill="#fef08a" rx="1"/>
</svg>`;

const SVG_CH2 = `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:10px;display:block;margin:10px auto;">
  <defs>
    <linearGradient id="ch2bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3b1d2a"/>
      <stop offset="100%" stop-color="#1f121b"/>
    </linearGradient>
  </defs>
  <rect width="420" height="180" rx="10" fill="url(#ch2bg)"/>
  <!-- Arched library window -->
  <path d="M160 130 L160 66 A50 50 0 0 1 260 66 L260 130 Z" fill="#1e3a5f" stroke="#f59e0b" stroke-width="3"/>
  <line x1="210" y1="16" x2="210" y2="130" stroke="#f59e0b" stroke-width="2"/>
  <line x1="160" y1="80" x2="260" y2="80" stroke="#f59e0b" stroke-width="2"/>
  <!-- Rain streaks -->
  <g stroke="#bae6fd" stroke-width="1.2" opacity="0.55">
    <line x1="176" y1="36" x2="170" y2="54"/><line x1="194" y1="50" x2="188" y2="68"/>
    <line x1="224" y1="32" x2="218" y2="52"/><line x1="242" y1="58" x2="236" y2="74"/>
    <line x1="184" y1="90" x2="178" y2="112"/><line x1="230" y1="96" x2="224" y2="118"/>
  </g>
  <!-- Bookshelves left & right -->
  <g fill="#5b2c3b" stroke="#2c111b" stroke-width="1">
    <rect x="18" y="24" width="112" height="140" rx="3"/>
    <rect x="290" y="24" width="112" height="140" rx="3"/>
  </g>
  <g>
    <rect x="28" y="38" width="14" height="32" fill="#f59e0b"/><rect x="44" y="42" width="12" height="28" fill="#ec4899"/>
    <rect x="58" y="36" width="15" height="34" fill="#8b5cf6"/><rect x="75" y="44" width="14" height="26" fill="#14b8a6"/>
    <rect x="92" y="38" width="16" height="32" fill="#eab308"/><rect x="110" y="46" width="12" height="24" fill="#fb7185"/>
    <rect x="28" y="88" width="16" height="32" fill="#6366f1"/><rect x="46" y="82" width="14" height="38" fill="#f97316"/>
    <rect x="62" y="90" width="18" height="30" fill="#a855f7"/><rect x="82" y="84" width="12" height="36" fill="#facc15"/>
    <rect x="300" y="38" width="16" height="32" fill="#f472b6"/><rect x="318" y="44" width="12" height="26" fill="#f59e0b"/>
    <rect x="332" y="36" width="16" height="34" fill="#22d3ee"/><rect x="350" y="42" width="14" height="28" fill="#a78bfa"/>
    <rect x="366" y="40" width="16" height="30" fill="#fb7185"/><rect x="300" y="86" width="14" height="34" fill="#eab308"/>
    <rect x="316" y="84" width="18" height="36" fill="#818cf8"/><rect x="336" y="90" width="14" height="30" fill="#f43f5e"/>
    <rect x="352" y="82" width="16" height="38" fill="#10b981"/>
  </g>
  <rect x="0" y="150" width="420" height="30" fill="#180b12"/>
  <path d="M168 152 Q190 142 210 152 Q230 142 252 152 L252 162 Q230 152 210 162 Q190 152 168 162 Z" fill="#fef3c7" stroke="#b45309" stroke-width="1.5"/>
</svg>`;

const SVG_CH3 = `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;border-radius:10px;display:block;margin:10px auto;">
  <defs>
    <radialGradient id="ch3g" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.7"/>
      <stop offset="55%" stop-color="#4c1d95" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#0f0720"/>
    </radialGradient>
  </defs>
  <rect width="420" height="180" rx="10" fill="url(#ch3g)"/>
  <g transform="translate(210,90)">
    <circle r="60" fill="none" stroke="#fde68a" stroke-width="8" stroke-dasharray="14 9"/>
    <circle r="44" fill="none" stroke="#f59e0b" stroke-width="3"/>
    <circle r="28" fill="none" stroke="#ec4899" stroke-width="5" stroke-dasharray="8 6"/>
    <circle r="14" fill="#fef3c7"/>
    <path d="M0 -10 L3 -2 L10 0 L3 2 L0 10 L-3 2 L-10 0 L-3 -2 Z" fill="#7c3aed"/>
  </g>
  <g fill="#fef08a" opacity="0.85">
    <circle cx="70" cy="48" r="2.2"/><circle cx="110" cy="134" r="1.8"/><circle cx="348" cy="52" r="2.4"/>
    <circle cx="322" cy="128" r="1.6"/><circle cx="136" cy="40" r="1.5"/><circle cx="290" cy="144" r="2"/>
  </g>
</svg>`;

export function createSampleBook() {
  const now = new Date().toISOString();
  return {
    schemaVersion: 2,
    id: 'book-amberwood-001',
    metadata: {
      title: 'The Clockwork Cat of Amberwood',
      subtitle: 'An Illustrated Interactive Story Book',
      author: 'SeOgGy Studio',
      edition: 'First Edition',
      publisher: 'SeOtes Press',
      isbn: '978-0-987654-32-1',
      year: '2026',
      language: 'en-US'
    },
    layout: {
      pageSize: 'a5', // a4, a5, letter, trade6x9, square, landscape, custom
      customWidthMm: 148,
      customHeightMm: 210,
      orientation: 'portrait',
      spreadMode: true,
      showGuides: false,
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
      crossfadeSeconds: 2.2,
      duckWhileNarrating: true,
      duckRatio: 0.25,
      flipSoundEnabled: true,
      narrationMode: 'tts', // tts | audio
      ttsRate: 0.96,
      ttsPitch: 1.0,
      ttsVoice: '',
      autoAdvanceOnNarrationEnd: true,
      narrationHighlightEnabled: true,
      narrationHighlightColor: '#fbcfe8',
      narrationHighlightMode: 'word'
    },
    sections: [
      {
        id: 'sec-cover',
        name: 'Cover',
        numberingFormat: 'none',
        restartNumbering: true,
        startNumber: 1,
        showHeaderFooter: false
      },
      {
        id: 'sec-front',
        name: 'Front Matter',
        numberingFormat: 'roman-lower',
        restartNumbering: true,
        startNumber: 1,
        showHeaderFooter: true
      },
      {
        id: 'sec-story',
        name: 'Main Story',
        numberingFormat: 'arabic',
        restartNumbering: true,
        startNumber: 1,
        showHeaderFooter: true
      },
      {
        id: 'sec-back',
        name: 'Back Cover',
        numberingFormat: 'none',
        restartNumbering: false,
        startNumber: 1,
        showHeaderFooter: false
      }
    ],
    chapters: [
      {
        id: 'ch-front',
        number: '',
        title: 'Title & Preface',
        sectionId: 'sec-front',
        bgm: {
          type: 'preset',
          presetId: 'starlight',
          name: 'Starlight Lullaby',
          volume: 0.55,
          loop: true,
          dataUrl: ''
        }
      },
      {
        id: 'ch-1',
        number: '1',
        title: 'The Lantern Alley',
        sectionId: 'sec-story',
        bgm: {
          type: 'preset',
          presetId: 'forest',
          name: 'Enchanted Forest',
          volume: 0.65,
          loop: true,
          dataUrl: ''
        }
      },
      {
        id: 'ch-2',
        number: '2',
        title: 'The Whispering Library',
        sectionId: 'sec-story',
        bgm: {
          type: 'preset',
          presetId: 'rainy',
          name: 'Rainy Library',
          volume: 0.7,
          loop: true,
          dataUrl: ''
        }
      },
      {
        id: 'ch-3',
        number: '3',
        title: 'The Golden Gear',
        sectionId: 'sec-story',
        bgm: {
          type: 'preset',
          presetId: 'mystery',
          name: 'Mystery Manor',
          volume: 0.65,
          loop: true,
          dataUrl: ''
        }
      }
    ],
    pages: [
      {
        id: 'pg-cover',
        kind: 'cover',
        sectionId: 'sec-cover',
        chapterId: 'ch-front',
        isChapterStart: false,
        hideHeaderFooter: true,
        columns: 1,
        dropCap: false,
        backgroundColor: '#1f1135',
        textColor: '#fef3c7',
        borderStyle: 'ornate',
        html: `<div style="text-align:center;display:flex;flex-direction:column;justify-content:space-between;height:100%;padding:26px 10px 18px;">
          <div>
            <p style="letter-spacing:0.28em;font-size:9pt;text-transform:uppercase;color:#f9a8d4;margin-bottom:10px;">SeOtes Interactive Edition</p>
            <h1 style="font-size:26pt;line-height:1.15;color:#fef3c7;margin:6px 0 8px;font-family:Georgia,serif;">The Clockwork Cat of Amberwood</h1>
            <p style="font-style:italic;font-size:11.5pt;color:#ddd6fe;margin-top:4px;">An Illustrated Story Book with Narration &amp; Ambient BGM</p>
          </div>
          <div>${SVG_COVER}</div>
          <div>
            <div style="width:70px;height:2px;background:#f59e0b;margin:0 auto 12px;border-radius:2px;"></div>
            <p style="font-size:11pt;letter-spacing:0.14em;text-transform:uppercase;color:#fde68a;">SeOgGy Studio</p>
            <p style="font-size:8.5pt;color:#c4b5fd;margin-top:4px;">SeOtes Press · 2026</p>
          </div>
        </div>`,
        narration: {
          mode: 'tts',
          script: 'The Clockwork Cat of Amberwood. An illustrated interactive story book by SeOgGy Studio. Flip the page to begin the journey.',
          audioDataUrl: '',
          audioName: ''
        }
      },
      {
        id: 'pg-title',
        kind: 'frontmatter',
        sectionId: 'sec-front',
        chapterId: 'ch-front',
        isChapterStart: true,
        hideHeaderFooter: true,
        columns: 1,
        dropCap: false,
        backgroundColor: '#fffdf8',
        textColor: '#1f1629',
        borderStyle: 'double',
        html: `<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;height:100%;gap:14px;">
          <p style="font-size:9pt;letter-spacing:0.25em;text-transform:uppercase;color:#7c3aed;">Copyright &amp; Dedication</p>
          <h2 style="font-size:18pt;color:#2e1065;margin-top:8px;">The Clockwork Cat of Amberwood</h2>
          <p style="color:#6b6275;font-size:10pt;max-width:85%;margin:0 auto;">For every dreamer who listens to the quiet ticking of midnight clocks, and every storyteller who gives words a melody.</p>
          <div style="margin:22px auto;width:54px;height:1px;background:#d8b4fe;"></div>
          <p style="font-size:8.5pt;color:#6b6275;line-height:1.7;">Published by SeOtes Press · First Edition (2026)<br/>Created &amp; typeset in <strong>SeOtes Studio v2</strong><br/>ISBN 978-0-987654-32-1<br/><br/><em>All chapters feature custom ambient BGM that crossfades smoothly as you turn the pages.</em></p>
        </div>`,
        narration: {
          mode: 'tts',
          script: 'For every dreamer who listens to the quiet ticking of midnight clocks, and every storyteller who gives words a melody.',
          audioDataUrl: '',
          audioName: ''
        }
      },
      {
        id: 'pg-toc',
        kind: 'toc',
        sectionId: 'sec-front',
        chapterId: 'ch-front',
        isChapterStart: false,
        hideHeaderFooter: false,
        columns: 1,
        dropCap: false,
        backgroundColor: '#fffdf8',
        textColor: '#1f1629',
        borderStyle: 'none',
        html: `<div style="padding-top:10px;">
          <p style="text-align:center;letter-spacing:0.24em;font-size:8.5pt;text-transform:uppercase;color:#7c3aed;">Contents</p>
          <h2 style="text-align:center;font-size:20pt;margin:6px 0 22px;color:#2e1065;">Table of Chapters</h2>
          <div style="border-top:1px solid #e9d5ff;padding-top:12px;">
            <p style="display:flex;justify-content:space-between;margin:10px 0;"><strong>Chapter 1 — The Lantern Alley</strong><span style="color:#6d28d9;">1</span></p>
            <p style="font-size:9pt;color:#6b6275;margin:-6px 0 12px;font-style:italic;">♪ Ambient BGM: Enchanted Forest</p>
            <p style="display:flex;justify-content:space-between;margin:10px 0;"><strong>Chapter 2 — The Whispering Library</strong><span style="color:#6d28d9;">3</span></p>
            <p style="font-size:9pt;color:#6b6275;margin:-6px 0 12px;font-style:italic;">♪ Ambient BGM: Rainy Library</p>
            <p style="display:flex;justify-content:space-between;margin:10px 0;"><strong>Chapter 3 — The Golden Gear</strong><span style="color:#6d28d9;">5</span></p>
            <p style="font-size:9pt;color:#6b6275;margin:-6px 0 12px;font-style:italic;">♪ Ambient BGM: Mystery Manor</p>
          </div>
          <blockquote class="callout-box" style="margin-top:18px;font-size:8.8pt;line-height:1.45;"><strong>Tip:</strong> Switch to <em>Header &amp; Footer</em> in the ribbon to customize running headers, section numbering (Roman → Arabic), mirror margins, and page sizes just like Word &amp; InDesign.</blockquote>
        </div>`,
        narration: {
          mode: 'tts',
          script: 'Table of chapters. Chapter one, The Lantern Alley. Chapter two, The Whispering Library. Chapter three, The Golden Gear.',
          audioDataUrl: '',
          audioName: ''
        }
      },
      {
        id: 'pg-ch1-p1',
        kind: 'body',
        sectionId: 'sec-story',
        chapterId: 'ch-1',
        isChapterStart: true,
        hideHeaderFooter: false,
        columns: 1,
        dropCap: true,
        backgroundColor: '#fffdf8',
        textColor: '#1f1629',
        borderStyle: 'none',
        html: `<p class="chapter-kicker">Chapter One</p>
          <h2 class="chapter-heading">The Lantern Alley</h2>
          ${SVG_CH1}
          <p>Beneath the velvet sky of Amberwood, a single amber lantern swung gently above cobblestone streets. Every evening at dusk, when the baker locked his shutters and the clocktower chimed seven, a small split-furred cat stepped out from the shadows.</p>
          <p>One half of his coat was midnight velvet; the other shone like toasted honey. Yet the villagers loved him most for the quiet, rhythmic <em>tick-tick-purr</em> echoing softly behind his brass collar.</p>`,
        narration: {
          mode: 'tts',
          script: '',
          audioDataUrl: '',
          audioName: ''
        }
      },
      {
        id: 'pg-ch1-p2',
        kind: 'body',
        sectionId: 'sec-story',
        chapterId: 'ch-1',
        isChapterStart: false,
        hideHeaderFooter: false,
        columns: 1,
        dropCap: false,
        backgroundColor: '#fffdf8',
        textColor: '#1f1629',
        borderStyle: 'none',
        html: `<p>“You are late again, Milo,” whispered Nora, kneeling beside the fountain with a warm teacup in her palms. The clockwork cat tilted his head, his golden eye catching the lantern light like a tiny compass.</p>
          <p>He tapped a brass key twice against the rim of her saucer. Inscribed along its handle were three tiny letters: <strong>S · E · O</strong>.</p>
          <blockquote class="pull-quote">“Some maps are drawn on paper. Others are hidden inside the songs a city forgets.”</blockquote>
          <p>Before Nora could ask where the key belonged, the wind swept a scatter of violet petals down the lane—leading straight toward the old arched doors of the Amberwood Library.</p>
          <p class="scene-divider">✦ ✦ ✦</p>
          <p>With one flick of his honey-gold tail, Milo bounded into the mist, and Nora hurried closely behind.</p>`,
        narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
      },
      {
        id: 'pg-ch2-p1',
        kind: 'body',
        sectionId: 'sec-story',
        chapterId: 'ch-2',
        isChapterStart: true,
        hideHeaderFooter: false,
        columns: 1,
        dropCap: true,
        backgroundColor: '#fcf8f2',
        textColor: '#231826',
        borderStyle: 'none',
        html: `<p class="chapter-kicker">Chapter Two</p>
          <h2 class="chapter-heading">The Whispering Library</h2>
          ${SVG_CH2}
          <p>Rain tapped a gentle silver rhythm against the tall arched window. Inside, thousands of leather spines glowed faintly in candlelight, smelling of cedar wood, dried lavender, and old ink.</p>
          <p>Nora paused beneath the balcony. Whenever a chapter turned in the silence, the music of the room seemed to shift—soft rain outside blending with the hush of turning pages.</p>`,
        narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
      },
      {
        id: 'pg-ch2-p2',
        kind: 'body',
        sectionId: 'sec-story',
        chapterId: 'ch-2',
        isChapterStart: false,
        hideHeaderFooter: false,
        columns: 2,
        dropCap: false,
        backgroundColor: '#fcf8f2',
        textColor: '#231826',
        borderStyle: 'none',
        html: `<p>Milo leaped gracefully onto the oak reading table, landing beside a heavy volume clasped in bronze. Its crimson ribbon fluttered even though no window stood open.</p>
          <p>“Here,” Nora breathed, sliding the brass key into the clasp. With a crisp musical click, the lock sprang free and the cover swung wide.</p>
          <p>Across the parchment, sketches of tiny gears began to shimmer in violet ink. Each drawing bore a melody mark—notes arranged in concentric rings like the rings of a grand old clocktower.</p>
          <p>“It isn't just a book,” she whispered, tracing a glowing margin. “It's a musical instrument! Whoever winds the final page wakes the whole town.”</p>
          <p>Notice how this page uses <strong>InDesign-style two-column typesetting</strong>—you can toggle 1, 2, or 3 columns on any individual page in the Layout panel.</p>`,
        narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
      },
      {
        id: 'pg-ch3-p1',
        kind: 'body',
        sectionId: 'sec-story',
        chapterId: 'ch-3',
        isChapterStart: true,
        hideHeaderFooter: false,
        columns: 1,
        dropCap: true,
        backgroundColor: '#faf6ff',
        textColor: '#1e1330',
        borderStyle: 'none',
        html: `<p class="chapter-kicker">Chapter Three</p>
          <h2 class="chapter-heading">The Golden Gear</h2>
          ${SVG_CH3}
          <p>At the top of the spiral staircase, suspended beneath the star-glass dome, turned a great golden wheel missing a single tooth. Milo purred louder as Nora held up the key.</p>
          <p>When the brass key met the golden gear, a chord rippled across the sky—warm and bright, turning the violet clouds into shimmering morning amber. Amberwood breathed awake, one gentle heartbeat at a time.</p>
          <p class="scene-divider">❦</p>
          <p style="text-align:center;font-style:italic;color:#6d28d9;">And from that night forward, every story ever written in Amberwood remembered its own music.</p>`,
        narration: { mode: 'tts', script: '', audioDataUrl: '', audioName: '' }
      },
      {
        id: 'pg-back',
        kind: 'backcover',
        sectionId: 'sec-back',
        chapterId: 'ch-3',
        isChapterStart: false,
        hideHeaderFooter: true,
        columns: 1,
        dropCap: false,
        backgroundColor: '#1f1135',
        textColor: '#f5f3ff',
        borderStyle: 'ornate',
        html: `<div style="text-align:center;display:flex;flex-direction:column;justify-content:center;height:100%;gap:18px;padding:24px;">
          <p style="letter-spacing:0.25em;font-size:8.5pt;text-transform:uppercase;color:#f9a8d4;">The End</p>
          <h2 style="font-size:20pt;color:#fef3c7;">Every Note Becomes a World.</h2>
          <p style="font-size:10pt;color:#ddd6fe;line-height:1.7;max-width:85%;margin:0 auto;">This interactive storybook was authored, paginated, scored, and exported in <strong>SeOtes Studio v2</strong> — combining the precision of desktop publishing with the magic of living soundtracks and voice narration.</p>
          <div style="width:60px;height:2px;background:#f59e0b;margin:8px auto;"></div>
          <p style="font-size:8.5pt;color:#c4b5fd;">© 2026 SeOgGy · SeOtes Press<br/>Create your own book by editing any page or starting a new project.</p>
        </div>`,
        narration: {
          mode: 'tts',
          script: 'The end. Thank you for listening to The Clockwork Cat of Amberwood.',
          audioDataUrl: '',
          audioName: ''
        }
      }
    ],
    createdAt: now,
    updatedAt: now
  };
}
