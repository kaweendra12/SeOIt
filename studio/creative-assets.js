// Offline vector libraries for SeOtes Studio:
// Shapes, Storybook Clipart, Vector Icons, Word Art Presets, and Image Frame/Filter Presets

export const IMAGE_FRAMES = [
  { id: 'none', label: 'Plain' },
  { id: 'rounded', label: 'Rounded' },
  { id: 'shadow', label: 'Soft Shadow' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'circle', label: 'Circle' },
  { id: 'gold', label: 'Ornate Gold' },
  { id: 'purple', label: 'Story Card' },
  { id: 'tape', label: 'Scrapbook Tape' }
];

export const IMAGE_FILTERS = [
  { id: 'none', label: 'Original', css: 'none' },
  { id: 'sepia', label: 'Warm Sepia', css: 'sepia(0.55) contrast(1.04)' },
  { id: 'vintage', label: 'Vintage Film', css: 'sepia(0.28) contrast(0.95) brightness(1.05) saturate(0.85)' },
  { id: 'bw', label: 'Classic B&W', css: 'grayscale(1) contrast(1.12)' },
  { id: 'vivid', label: 'Storybook Vivid', css: 'saturate(1.38) contrast(1.06)' },
  { id: 'dream', label: 'Soft Dream', css: 'brightness(1.08) contrast(0.92) saturate(1.12)' }
];

export function getImageFilterCss(id) {
  return (IMAGE_FILTERS.find((f) => f.id === id) || IMAGE_FILTERS[0]).css;
}

// ===== SHAPES (16 crisp scalable vector shapes) =====
export const SHAPES = [
  { id: 'rect', name: 'Rectangle', path: (fill, stroke, sw) => `<rect x="${sw}" y="${sw}" width="${200 - sw * 2}" height="${140 - sw * 2}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 140' },
  { id: 'roundRect', name: 'Rounded Card', path: (fill, stroke, sw) => `<rect x="${sw}" y="${sw}" width="${200 - sw * 2}" height="${140 - sw * 2}" rx="22" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 140' },
  { id: 'pill', name: 'Pill Badge', path: (fill, stroke, sw) => `<rect x="${sw}" y="${sw}" width="${200 - sw * 2}" height="${90 - sw * 2}" rx="42" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 90' },
  { id: 'circle', name: 'Circle', path: (fill, stroke, sw) => `<ellipse cx="100" cy="100" rx="${98 - sw}" ry="${98 - sw}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 200' },
  { id: 'triangle', name: 'Triangle', path: (fill, stroke, sw) => `<polygon points="100,${sw + 4} ${196 - sw},${172 - sw} ${sw + 4},${172 - sw}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 180' },
  { id: 'diamond', name: 'Diamond', path: (fill, stroke, sw) => `<polygon points="100,${sw + 4} ${196 - sw},100 100,${196 - sw} ${sw + 4},100" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 200' },
  { id: 'star5', name: '5-Point Star', path: (fill, stroke, sw) => `<polygon points="100,8 127,70 194,75 142,118 158,186 100,149 42,186 58,118 6,75 73,70" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 196' },
  { id: 'starburst', name: 'Starburst Seal', path: (fill, stroke, sw) => {
    const pts = [];
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12 - Math.PI / 2;
      const r = i % 2 === 0 ? 92 : 68;
      pts.push(`${(100 + Math.cos(a) * r).toFixed(1)},${(100 + Math.sin(a) * r).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }, vb: '0 0 200 200' },
  { id: 'heart', name: 'Heart', path: (fill, stroke, sw) => `<path d="M100 176 C28 126 12 86 12 56 A44 44 0 0 1 100 42 A44 44 0 0 1 188 56 C188 86 172 126 100 176 Z" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 190' },
  { id: 'speech', name: 'Speech Bubble', path: (fill, stroke, sw) => `<path d="M26 12 H174 A20 20 0 0 1 194 32 V106 A20 20 0 0 1 174 126 H76 L40 162 L48 126 H26 A20 20 0 0 1 6 106 V32 A20 20 0 0 1 26 12 Z" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 170' },
  { id: 'thought', name: 'Thought Cloud', path: (fill, stroke, sw) => `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}"><path d="M46 116 C20 116 10 92 26 74 C18 48 44 26 70 36 C86 12 128 12 144 38 C174 32 194 58 180 82 C194 102 176 122 150 116 Z" stroke-linejoin="round"/><circle cx="48" cy="138" r="10"/><circle cx="28" cy="156" r="6"/></g>`, vb: '0 0 200 170' },
  { id: 'cloud', name: 'Fluffy Cloud', path: (fill, stroke, sw) => `<path d="M44 114 H160 C180 114 192 98 186 80 C182 66 168 58 154 60 C148 34 122 20 96 28 C78 18 52 30 48 54 C24 54 10 74 16 94 C20 108 32 114 44 114 Z" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 128' },
  { id: 'banner', name: 'Ribbon Banner', path: (fill, stroke, sw) => `<g fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"><polygon points="6,24 38,24 38,76 6,76 22,50"/><polygon points="194,24 162,24 162,76 194,76 178,50"/><rect x="28" y="14" width="144" height="58" rx="6"/></g>`, vb: '0 0 200 90' },
  { id: 'arrowRight', name: 'Arrow Right', path: (fill, stroke, sw) => `<polygon points="10,46 122,46 122,18 192,70 122,122 122,94 10,94" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 140' },
  { id: 'hexagon', name: 'Hexagon', path: (fill, stroke, sw) => `<polygon points="56,12 144,12 192,90 144,168 56,168 8,90" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 180' },
  { id: 'shield', name: 'Story Crest', path: (fill, stroke, sw) => `<path d="M100 10 L182 36 V96 C182 144 146 174 100 192 C54 174 18 144 18 96 V36 Z" stroke-linejoin="round" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`, vb: '0 0 200 202' }
];

export function renderShapeSvg(shapeId, fill = '#f5d0fe', stroke = '#7c3aed', strokeWidth = 4) {
  const s = SHAPES.find((x) => x.id === shapeId) || SHAPES[0];
  const sw = Math.max(0, Number(strokeWidth) || 0);
  const actualStroke = sw === 0 ? 'none' : stroke;
  return `<svg viewBox="${s.vb}" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible;">${s.path(fill, actualStroke, sw)}</svg>`;
}

// ===== STORYBOOK CLIPART (16 charming multi-color illustrated SVGs) =====
export const CLIPART = [
  {
    id: 'seotes-cat', name: 'SeOtes Cat', cat: 'Characters',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <rect x="14" y="14" width="152" height="152" rx="34" fill="#d946ef"/>
      <path d="M48 76 L40 30 L78 52 Q90 48 102 52 L140 30 L132 76 Q142 132 90 144 Q38 132 48 76 Z" fill="#18121f" stroke="#111" stroke-width="5" stroke-linejoin="round"/>
      <path d="M90 50 Q102 48 102 52 L140 30 L132 76 Q142 132 90 144 Z" fill="#fb923c"/>
      <ellipse cx="68" cy="92" rx="13" ry="15" fill="#fbbf24"/><ellipse cx="68" cy="92" rx="5" ry="9" fill="#18121f"/>
      <ellipse cx="112" cy="92" rx="13" ry="15" fill="#18121f"/><ellipse cx="112" cy="92" rx="5" ry="9" fill="#fef3c7"/>
      <path d="M84 106 L90 112 L96 106" fill="none" stroke="#fef3c7" stroke-width="4" stroke-linecap="round"/>
      <path d="M76 116 Q90 128 104 116" fill="none" stroke="#fef3c7" stroke-width="4" stroke-linecap="round"/>
      <line x1="28" y1="100" x2="54" y2="104" stroke="#18121f" stroke-width="4" stroke-linecap="round"/>
      <line x1="26" y1="114" x2="52" y2="112" stroke="#18121f" stroke-width="4" stroke-linecap="round"/>
      <line x1="152" y1="100" x2="126" y2="104" stroke="#18121f" stroke-width="4" stroke-linecap="round"/>
      <line x1="154" y1="114" x2="128" y2="112" stroke="#18121f" stroke-width="4" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'owl-scholar', name: 'Wise Owl', cat: 'Characters',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="90" cy="112" rx="52" ry="54" fill="#92400e"/>
      <ellipse cx="90" cy="122" rx="34" ry="38" fill="#fde68a"/>
      <path d="M48 64 L54 28 L76 48 Z" fill="#78350f"/><path d="M132 64 L126 28 L104 48 Z" fill="#78350f"/>
      <ellipse cx="90" cy="70" rx="44" ry="34" fill="#b45309"/>
      <circle cx="72" cy="68" r="18" fill="#fffbeb" stroke="#78350f" stroke-width="4"/>
      <circle cx="108" cy="68" r="18" fill="#fffbeb" stroke="#78350f" stroke-width="4"/>
      <circle cx="72" cy="68" r="8" fill="#1e1b4b"/><circle cx="108" cy="68" r="8" fill="#1e1b4b"/>
      <circle cx="75" cy="65" r="3" fill="#fff"/><circle cx="111" cy="65" r="3" fill="#fff"/>
      <polygon points="82,78 98,78 90,94" fill="#f59e0b"/>
      <path d="M68 158 L62 168 M74 158 L74 168 M106 158 L106 168 M112 158 L118 168" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>
      <polygon points="44,34 90,14 136,34 90,50" fill="#312e81"/>
      <line x1="132" y1="36" x2="140" y2="60" stroke="#fbbf24" stroke-width="4"/>
    </svg>`
  },
  {
    id: 'magic-book', name: 'Magic Book', cat: 'Magic',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <g fill="#facc15"><polygon points="90,14 95,28 110,30 98,38 102,52 90,44 78,52 82,38 70,30 85,28"/><circle cx="52" cy="48" r="5" fill="#f472b6"/><circle cx="132" cy="44" r="6" fill="#38bdf8"/><circle cx="116" cy="24" r="3.5" fill="#c084fc"/></g>
      <path d="M22 86 Q56 68 90 88 Q124 68 158 86 L158 148 Q124 132 90 152 Q56 132 22 148 Z" fill="#fef3c7" stroke="#6d28d9" stroke-width="6" stroke-linejoin="round"/>
      <line x1="90" y1="88" x2="90" y2="152" stroke="#6d28d9" stroke-width="5"/>
      <path d="M36 102 Q58 94 76 104 M36 118 Q58 110 76 120 M104 104 Q122 94 144 102 M104 120 Q122 110 144 118" stroke="#a855f7" stroke-width="3.5" stroke-linecap="round" fill="none"/>
      <path d="M18 146 L90 160 L162 146" stroke="#ec4899" stroke-width="6" stroke-linecap="round" fill="none"/>
    </svg>`
  },
  {
    id: 'lantern', name: 'Amber Lantern', cat: 'Magic',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <circle cx="90" cy="100" r="64" fill="#fde68a" opacity="0.45"/>
      <path d="M74 36 C74 16 106 16 106 36" fill="none" stroke="#475569" stroke-width="6"/>
      <polygon points="56,52 124,52 110,36 70,36" fill="#334155"/>
      <rect x="52" y="54" width="76" height="86" rx="18" fill="#fef08a" stroke="#334155" stroke-width="6"/>
      <circle cx="90" cy="98" r="24" fill="#f59e0b" opacity="0.85"/>
      <ellipse cx="90" cy="98" rx="10" ry="16" fill="#fffbeb"/>
      <polygon points="48,142 132,142 122,158 58,158" fill="#334155"/>
      <line x1="90" y1="54" x2="90" y2="140" stroke="#334155" stroke-width="3" opacity="0.45"/>
    </svg>`
  },
  {
    id: 'moon-stars', name: 'Moon & Stars', cat: 'Nature',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <circle cx="90" cy="90" r="68" fill="#1e1b4b"/>
      <path d="M108 42 A46 46 0 1 0 128 122 A36 36 0 1 1 108 42 Z" fill="#fde68a"/>
      <polygon points="122,52 126,62 136,64 128,70 130,80 122,74 114,80 116,70 108,64 118,62" fill="#f9a8d4"/>
      <circle cx="136" cy="98" r="4" fill="#fff"/><circle cx="62" cy="54" r="3.5" fill="#bae6fd"/><circle cx="72" cy="134" r="3" fill="#fde68a"/>
    </svg>`
  },
  {
    id: 'enchanted-tree', name: 'Story Tree', cat: 'Nature',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <path d="M78 158 L82 96 L98 96 L102 158 Z" fill="#78350f"/>
      <circle cx="90" cy="70" r="42" fill="#10b981"/>
      <circle cx="58" cy="86" r="28" fill="#059669"/>
      <circle cx="122" cy="86" r="28" fill="#059669"/>
      <circle cx="76" cy="54" r="22" fill="#34d399" opacity="0.75"/>
      <circle cx="66" cy="76" r="5" fill="#f472b6"/><circle cx="110" cy="64" r="5" fill="#fbbf24"/><circle cx="96" cy="92" r="4.5" fill="#f472b6"/>
      <ellipse cx="90" cy="160" rx="48" ry="8" fill="#065f46" opacity="0.35"/>
    </svg>`
  },
  {
    id: 'rainbow-cloud', name: 'Rainbow Cloud', cat: 'Nature',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <path d="M24 116 A66 66 0 0 1 156 116" fill="none" stroke="#ef4444" stroke-width="12"/>
      <path d="M36 116 A54 54 0 0 1 144 116" fill="none" stroke="#f59e0b" stroke-width="12"/>
      <path d="M48 116 A42 42 0 0 1 132 116" fill="none" stroke="#fde047" stroke-width="12"/>
      <path d="M60 116 A30 30 0 0 1 120 116" fill="none" stroke="#10b981" stroke-width="12"/>
      <path d="M72 116 A18 18 0 0 1 108 116" fill="none" stroke="#8b5cf6" stroke-width="12"/>
      <g fill="#f8fafc" stroke="#cbd5e1" stroke-width="3">
        <circle cx="34" cy="122" r="18"/><circle cx="52" cy="116" r="16"/>
        <circle cx="146" cy="122" r="18"/><circle cx="128" cy="116" r="16"/>
      </g>
    </svg>`
  },
  {
    id: 'butterfly', name: 'Butterfly', cat: 'Nature',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="56" cy="70" rx="38" ry="30" transform="rotate(-24 56 70)" fill="#ec4899"/>
      <ellipse cx="124" cy="70" rx="38" ry="30" transform="rotate(24 124 70)" fill="#ec4899"/>
      <ellipse cx="64" cy="118" rx="28" ry="22" transform="rotate(20 64 118)" fill="#a855f7"/>
      <ellipse cx="116" cy="118" rx="28" ry="22" transform="rotate(-20 116 118)" fill="#a855f7"/>
      <circle cx="48" cy="64" r="10" fill="#fde68a"/><circle cx="132" cy="64" r="10" fill="#fde68a"/>
      <ellipse cx="90" cy="96" rx="8" ry="38" fill="#1e1b4b"/>
      <path d="M86 60 Q72 36 62 34 M94 60 Q108 36 118 34" stroke="#1e1b4b" stroke-width="4" stroke-linecap="round" fill="none"/>
    </svg>`
  },
  {
    id: 'castle', name: 'Dream Castle', cat: 'Places',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <rect x="34" y="88" width="112" height="70" fill="#c4b5fd" stroke="#4c1d95" stroke-width="4"/>
      <rect x="26" y="64" width="28" height="94" fill="#a78bfa" stroke="#4c1d95" stroke-width="4"/>
      <rect x="126" y="64" width="28" height="94" fill="#a78bfa" stroke="#4c1d95" stroke-width="4"/>
      <rect x="72" y="50" width="36" height="108" fill="#ddd6fe" stroke="#4c1d95" stroke-width="4"/>
      <polygon points="20,66 40,26 60,66" fill="#ec4899"/><polygon points="120,66 140,26 160,66" fill="#ec4899"/>
      <polygon points="64,52 90,10 116,52" fill="#7c3aed"/>
      <path d="M74 158 V126 A16 16 0 0 1 106 126 V158 Z" fill="#4c1d95"/>
      <circle cx="90" cy="76" r="8" fill="#fde68a"/><circle cx="40" cy="92" r="5" fill="#fde68a"/><circle cx="140" cy="92" r="5" fill="#fde68a"/>
    </svg>`
  },
  {
    id: 'cottage', name: 'Cozy Cottage', cat: 'Places',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <rect x="116" y="42" width="18" height="36" fill="#92400e"/>
      <rect x="38" y="84" width="104" height="72" rx="4" fill="#fef3c7" stroke="#78350f" stroke-width="4"/>
      <polygon points="22,88 90,32 158,88" fill="#e11d48" stroke="#881337" stroke-width="4" stroke-linejoin="round"/>
      <path d="M76 156 V116 A14 14 0 0 1 104 116 V156 Z" fill="#b45309"/>
      <rect x="48" y="102" width="20" height="20" rx="3" fill="#bae6fd" stroke="#78350f" stroke-width="3"/>
      <rect x="112" y="102" width="20" height="20" rx="3" fill="#bae6fd" stroke="#78350f" stroke-width="3"/>
    </svg>`
  },
  {
    id: 'vintage-key', name: 'Golden Key', cat: 'Objects',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-35 90 90)">
        <circle cx="54" cy="90" r="28" fill="none" stroke="#f59e0b" stroke-width="12"/>
        <circle cx="54" cy="90" r="12" fill="#fde68a"/>
        <rect x="82" y="83" width="76" height="14" rx="5" fill="#f59e0b"/>
        <rect x="128" y="96" width="10" height="22" rx="3" fill="#d97706"/>
        <rect x="144" y="96" width="10" height="16" rx="3" fill="#d97706"/>
      </g>
    </svg>`
  },
  {
    id: 'quill-ink', name: 'Quill & Ink', cat: 'Objects',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <rect x="40" y="108" width="44" height="46" rx="10" fill="#1e1b4b" stroke="#6366f1" stroke-width="4"/>
      <rect x="48" y="96" width="28" height="14" rx="3" fill="#475569"/>
      <path d="M62 110 C82 70 116 32 152 24 C144 64 114 96 76 112 Z" fill="#f9a8d4" stroke="#9d174d" stroke-width="4" stroke-linejoin="round"/>
      <line x1="62" y1="112" x2="146" y2="30" stroke="#4c1d95" stroke-width="4" stroke-linecap="round"/>
    </svg>`
  },
  {
    id: 'compass', name: 'Compass Rose', cat: 'Objects',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <circle cx="90" cy="90" r="68" fill="#fef3c7" stroke="#b45309" stroke-width="8"/>
      <circle cx="90" cy="90" r="56" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="6 5"/>
      <polygon points="90,26 104,90 90,104 76,90" fill="#ef4444"/>
      <polygon points="90,154 104,90 90,76 76,90" fill="#334155"/>
      <polygon points="26,90 90,76 104,90 90,104" fill="#0ea5e9"/>
      <polygon points="154,90 90,76 76,90 90,104" fill="#0ea5e9"/>
      <circle cx="90" cy="90" r="10" fill="#f59e0b" stroke="#fff" stroke-width="3"/>
    </svg>`
  },
  {
    id: 'magic-wand', name: 'Magic Wand', cat: 'Magic',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-35 90 90)">
        <rect x="30" y="82" width="96" height="16" rx="8" fill="#312e81"/>
        <rect x="108" y="82" width="18" height="16" rx="3" fill="#f8fafc"/>
      </g>
      <polygon points="128,28 136,46 156,48 140,60 144,80 128,68 112,80 116,60 100,48 120,46" fill="#facc15" stroke="#ca8a04" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="156" cy="24" r="5" fill="#ec4899"/><circle cx="92" cy="30" r="4" fill="#38bdf8"/><circle cx="156" cy="88" r="4" fill="#a855f7"/>
    </svg>`
  },
  {
    id: 'crown', name: 'Royal Crown', cat: 'Magic',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <path d="M26 128 L18 58 L60 88 L90 40 L120 88 L162 58 L154 128 Z" fill="#fbbf24" stroke="#b45309" stroke-width="5" stroke-linejoin="round"/>
      <rect x="26" y="128" width="128" height="18" rx="6" fill="#d97706"/>
      <circle cx="90" cy="108" r="10" fill="#ec4899" stroke="#fff" stroke-width="2"/>
      <circle cx="54" cy="112" r="7" fill="#38bdf8"/><circle cx="126" cy="112" r="7" fill="#38bdf8"/>
      <circle cx="18" cy="54" r="7" fill="#fde68a"/><circle cx="90" cy="36" r="8" fill="#fde68a"/><circle cx="162" cy="54" r="7" fill="#fde68a"/>
    </svg>`
  },
  {
    id: 'sail-boat', name: 'Story Boat', cat: 'Places',
    svg: `<svg viewBox="0 0 180 180" xmlns="http://www.w3.org/2000/svg">
      <polygon points="88,26 88,112 142,112" fill="#f472b6" stroke="#9d174d" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="82,42 82,112 42,112" fill="#fef3c7" stroke="#b45309" stroke-width="4" stroke-linejoin="round"/>
      <path d="M26 116 H154 L138 144 H42 Z" fill="#78350f" stroke="#451a03" stroke-width="4" stroke-linejoin="round"/>
      <path d="M16 150 Q38 140 60 150 T104 150 T148 150 T170 150" fill="none" stroke="#0ea5e9" stroke-width="7" stroke-linecap="round"/>
    </svg>`
  }
];

export const CLIPART_CATEGORIES = ['All', ...new Set(CLIPART.map((c) => c.cat))];

// ===== VECTOR ICONS (28 crisp monochrome recolorable icons) =====
export const VECTOR_ICONS = [
  { id: 'sparkles', name: 'Sparkles', cat: 'Magic', d: '<path d="M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3z"/>' },
  { id: 'star', name: 'Star', cat: 'Symbols', d: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>' },
  { id: 'heart', name: 'Heart', cat: 'Symbols', d: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z"/>' },
  { id: 'moon', name: 'Moon', cat: 'Nature', d: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>' },
  { id: 'sun', name: 'Sun', cat: 'Nature', d: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>' },
  { id: 'cloud', name: 'Cloud', cat: 'Nature', d: '<path d="M18 10h-1.3A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>' },
  { id: 'flame', name: 'Flame', cat: 'Nature', d: '<path d="M12 2c.5 4-3 6-3 10a5 5 0 0 0 10 0c0-3-2-5-2-8 1 2 5 5 5 9a8 8 0 1 1-16 0c0-5 6-8 6-11z"/>' },
  { id: 'leaf', name: 'Leaf', cat: 'Nature', d: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/>' },
  { id: 'flower', name: 'Flower', cat: 'Nature', d: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="6" r="2.5"/><circle cx="12" cy="18" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="12" r="2.5"/>' },
  { id: 'feather', name: 'Feather', cat: 'Story', d: '<path d="M20.2 12.2a6 6 0 0 0-8.5-8.5L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/>' },
  { id: 'book', name: 'Book', cat: 'Story', d: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>' },
  { id: 'music', name: 'Music Note', cat: 'Story', d: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' },
  { id: 'crown', name: 'Crown', cat: 'Magic', d: '<path d="M2 18h20l-2-12-5 5-3-7-3 7-5-5-2 12z"/>' },
  { id: 'gem', name: 'Gemstone', cat: 'Magic', d: '<polygon points="6 3 18 3 22 9 12 22 2 9 6 3"/><polyline points="2 9 22 9"/><polyline points="12 22 8 9 12 3 16 9 12 22"/>' },
  { id: 'key', name: 'Key', cat: 'Objects', d: '<circle cx="8" cy="15" r="4"/><path d="M10.9 12.1L20 3M16 7l3 3M18 5l2 2"/>' },
  { id: 'bell', name: 'Bell', cat: 'Objects', d: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>' },
  { id: 'compass', name: 'Compass', cat: 'Objects', d: '<circle cx="12" cy="12" r="10"/><polygon points="16.2 7.8 14.1 14.1 7.8 16.2 9.9 9.9 16.2 7.8"/>' },
  { id: 'map', name: 'Map Pin', cat: 'Objects', d: '<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>' },
  { id: 'camera', name: 'Camera', cat: 'Objects', d: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>' },
  { id: 'gift', name: 'Gift', cat: 'Objects', d: '<rect x="3" y="8" width="18" height="4"/><rect x="5" y="12" width="14" height="9"/><line x1="12" y1="8" x2="12" y2="21"/><path d="M12 8H7.5a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8zM12 8h4.5a2.5 2.5 0 0 0 0-5C13 3 12 8 12 8z"/>' },
  { id: 'award', name: 'Award', cat: 'Symbols', d: '<circle cx="12" cy="8" r="6"/><path d="M15.5 12.9L17 22l-5-3-5 3 1.5-9.1"/>' },
  { id: 'bookmark', name: 'Bookmark', cat: 'Story', d: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>' },
  { id: 'check', name: 'Check Seal', cat: 'Symbols', d: '<circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-6"/>' },
  { id: 'bolt', name: 'Lightning', cat: 'Magic', d: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>' },
  { id: 'smile', name: 'Smile', cat: 'Symbols', d: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>' },
  { id: 'anchor', name: 'Anchor', cat: 'Objects', d: '<circle cx="12" cy="5" r="3"/><line x1="12" y1="22" x2="12" y2="8"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>' },
  { id: 'flag', name: 'Flag', cat: 'Symbols', d: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>' },
  { id: 'coffee', name: 'Teacup', cat: 'Objects', d: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>' }
];

export const ICON_CATEGORIES = ['All', ...new Set(VECTOR_ICONS.map((i) => i.cat))];

export function renderVectorIconSvg(iconId, color = '#6d28d9') {
  const ic = VECTOR_ICONS.find((x) => x.id === iconId) || VECTOR_ICONS[0];
  return `<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;">${ic.d}</svg>`;
}

// ===== WORD ART PRESETS (10 stunning editable display text styles) =====
export const WORD_ART_STYLES = [
  { id: 'sunset', name: 'Sunset Gradient', font: 'Georgia, serif', colorA: '#f59e0b', colorB: '#ec4899', stroke: '', shadow: 'rgba(131,24,67,0.28)', curved: false },
  { id: 'royal-gold', name: 'Royal Gold 3D', font: 'Georgia, serif', colorA: '#fde68a', colorB: '#b45309', stroke: '#78350f', shadow: 'rgba(120,53,15,0.45)', curved: false },
  { id: 'neon-berry', name: 'Neon Berry', font: '"Segoe UI", sans-serif', colorA: '#f472b6', colorB: '#7c3aed', stroke: '', shadow: 'rgba(236,72,153,0.55)', curved: false },
  { id: 'arch-magic', name: 'Storybook Arch', font: 'Georgia, serif', colorA: '#7c3aed', colorB: '#ec4899', stroke: '', shadow: 'rgba(76,29,149,0.25)', curved: true },
  { id: 'candy-pop', name: 'Candy Bubble', font: '"Trebuchet MS", sans-serif', colorA: '#fb7185', colorB: '#f472b6', stroke: '#ffffff', shadow: 'rgba(190,18,60,0.4)', curved: false },
  { id: 'ocean-wave', name: 'Ocean Breeze', font: '"Trebuchet MS", sans-serif', colorA: '#06b6d4', colorB: '#3b82f6', stroke: '', shadow: 'rgba(29,78,216,0.32)', curved: false },
  { id: 'forest-tale', name: 'Enchanted Leaf', font: 'Palatino, Georgia, serif', colorA: '#10b981', colorB: '#047857', stroke: '', shadow: 'rgba(6,78,59,0.32)', curved: false },
  { id: 'outline-ink', name: 'Midnight Outline', font: '"Segoe UI", sans-serif', colorA: '#ffffff', colorB: '#f5f3ff', stroke: '#312e81', shadow: 'rgba(49,46,129,0.35)', curved: false },
  { id: 'retro-shadow', name: 'Retro Shadow Pop', font: 'Georgia, serif', colorA: '#fb923c', colorB: '#e11d48', stroke: '#450a0a', shadow: '#fde047', curved: false },
  { id: 'magic-arc-gold', name: 'Golden Crest Arch', font: 'Georgia, serif', colorA: '#fef08a', colorB: '#d97706', stroke: '#78350f', shadow: 'rgba(0,0,0,0.38)', curved: true }
];

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function renderWordArtSvg(obj) {
  const st = WORD_ART_STYLES.find((w) => w.id === obj.wordArtStyle) || WORD_ART_STYLES[0];
  const colorA = obj.colorA || st.colorA;
  const colorB = obj.colorB || st.colorB;
  const stroke = obj.stroke !== undefined ? obj.stroke : st.stroke;
  const font = obj.fontFamily || st.font;
  const curved = typeof obj.curved === 'boolean' ? obj.curved : st.curved;
  const text = obj.text || 'Word Art';
  const gradId = `wa-g-${(obj.id || 'x').replace(/[^a-zA-Z0-9]/g, '')}`;
  const pathId = `wa-p-${(obj.id || 'x').replace(/[^a-zA-Z0-9]/g, '')}`;
  const fontSize = Math.max(20, Number(obj.fontSize) || 54);
  const strokeAttr = stroke ? `stroke="${stroke}" stroke-width="${obj.strokeWidth ?? 2.4}" paint-order="stroke fill"` : '';
  const filterShadow = obj.shadow === false ? '' : `style="filter:drop-shadow(2px 4px 0px ${st.shadow || 'rgba(0,0,0,0.28)'})"`;

  if (curved) {
    return `<svg viewBox="0 0 420 140" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible;">
      <defs>
        <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${colorA}"/>
          <stop offset="100%" stop-color="${colorB}"/>
        </linearGradient>
        <path id="${pathId}" d="M 22,122 Q 210,16 398,122" fill="none"/>
      </defs>
      <text font-family='${font}' font-weight="800" font-size="${Math.round(fontSize * 0.78)}" fill="url(#${gradId})" ${strokeAttr} ${filterShadow}>
        <textPath href="#${pathId}" startOffset="50%" text-anchor="middle">${esc(text)}</textPath>
      </text>
    </svg>`;
  }

  return `<svg viewBox="0 0 420 110" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;display:block;overflow:visible;">
    <defs>
      <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${colorA}"/>
        <stop offset="100%" stop-color="${colorB}"/>
      </linearGradient>
    </defs>
    <text x="210" y="68" text-anchor="middle" dominant-baseline="middle" font-family='${font}' font-weight="800" font-size="${fontSize}" fill="url(#${gradId})" ${strokeAttr} ${filterShadow}>${esc(text)}</text>
  </svg>`;
}
