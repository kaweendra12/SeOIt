// Floating Page Object Renderer & Interactive Manipulation Engine
// Shared across Editor, 3D Flipbook Viewer, PDF Export & Standalone HTML Export
// All positions & sizes use percentages (%) so layouts stay pixel-identical at every zoom & page size!

import {
  renderShapeSvg,
  CLIPART,
  renderVectorIconSvg,
  renderWordArtSvg,
  getImageFilterCss
} from './creative-assets.js';
import { escapeHtml } from './state.js';

export function renderSingleObjectInnerHtml(obj) {
  const type = obj.type;

  if (type === 'image') {
    const fit = obj.objectFit || 'cover';
    const filterCss = getImageFilterCss(obj.filter || 'none');
    const frame = obj.frameStyle || 'none';
    const borderCss = obj.borderWidth > 0 ? `border:${obj.borderWidth}px solid ${obj.borderColor || '#7c3aed'};` : '';
    const radius = frame === 'circle' ? '50%' : (frame === 'rounded' || frame === 'purple' ? '12px' : `${obj.borderRadius || 0}px`);
    let frameWrapStyle = 'width:100%;height:100%;display:flex;flex-direction:column;position:relative;box-sizing:border-box;';
    let imgStyle = `width:100%;flex:1;min-height:0;object-fit:${fit};filter:${filterCss};border-radius:${radius};display:block;${borderCss}`;
    let extraDecor = '';

    if (frame === 'shadow') {
      frameWrapStyle += 'filter:drop-shadow(0 8px 16px rgba(0,0,0,0.32));';
    } else if (frame === 'polaroid') {
      frameWrapStyle += 'background:#fff;padding:7% 7% 14%;box-shadow:0 8px 22px rgba(0,0,0,0.28);border-radius:3px;';
    } else if (frame === 'gold') {
      frameWrapStyle += 'padding:5px;border:3px solid #d97706;box-shadow:inset 0 0 0 2px #fde68a,0 6px 18px rgba(0,0,0,0.24);background:#fffdf8;';
    } else if (frame === 'purple') {
      frameWrapStyle += 'padding:5px;border:2px solid #7c3aed;border-radius:14px;background:rgba(124,58,237,0.08);box-shadow:0 8px 20px rgba(76,29,149,0.22);';
    } else if (frame === 'tape') {
      frameWrapStyle += 'box-shadow:0 8px 18px rgba(0,0,0,0.22);';
      extraDecor = `<div style="position:absolute;top:-7px;left:14%;width:28%;height:14px;background:rgba(253,230,138,0.82);transform:rotate(-8deg);pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,0.15);"></div>
        <div style="position:absolute;top:-7px;right:14%;width:28%;height:14px;background:rgba(253,230,138,0.82);transform:rotate(7deg);pointer-events:none;box-shadow:0 1px 3px rgba(0,0,0,0.15);"></div>`;
    }

    const captionHtml = obj.caption
      ? `<div style="text-align:center;font-size:8.5pt;font-style:italic;color:${obj.captionColor || '#4b4358'};margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(obj.caption)}</div>`
      : '';

    return `<div style="${frameWrapStyle}">${extraDecor}<img src="${obj.src}" alt="${escapeHtml(obj.name || 'Image')}" draggable="false" style="${imgStyle}"/>${captionHtml}</div>`;
  }

  if (type === 'shape') {
    const svg = renderShapeSvg(obj.shapeId || 'roundRect', obj.fill || '#f5d0fe', obj.stroke || '#7c3aed', obj.strokeWidth ?? 4);
    const labelHtml = obj.text
      ? `<div style="position:absolute;inset:10%;display:flex;align-items:center;justify-content:center;text-align:center;color:${obj.textColor || '#2e1065'};font-family:${obj.fontFamily || '"Segoe UI", sans-serif'};font-size:${obj.fontSize || 11}pt;font-weight:${obj.fontWeight || 600};line-height:1.25;word-break:break-word;pointer-events:none;">${escapeHtml(obj.text)}</div>`
      : '';
    return `<div style="width:100%;height:100%;position:relative;${obj.shadow ? 'filter:drop-shadow(0 6px 12px rgba(0,0,0,0.22));' : ''}">${svg}${labelHtml}</div>`;
  }

  if (type === 'textbox') {
    const bg = obj.transparent ? 'transparent' : (obj.fill || '#fff8e7');
    const border = (obj.strokeWidth ?? 1.5) > 0 ? `${obj.strokeWidth ?? 1.5}px solid ${obj.stroke || '#c4b5fd'}` : 'none';
    const shadow = obj.shadow ? 'box-shadow:0 8px 20px rgba(0,0,0,0.16);' : '';
    const radius = `${obj.borderRadius ?? 8}px`;
    const pad = `${obj.padding ?? 10}px`;
    const html = obj.text ? escapeHtml(obj.text).replace(/\n/g, '<br>') : 'Double-click to edit text…';
    return `<div style="width:100%;height:100%;background:${bg};border:${border};border-radius:${radius};padding:${pad};${shadow}color:${obj.textColor || '#1f1629'};font-family:${obj.fontFamily || 'Georgia, serif'};font-size:${obj.fontSize || 11}pt;line-height:1.45;text-align:${obj.align || 'left'};font-weight:${obj.bold ? 700 : 400};font-style:${obj.italic ? 'italic' : 'normal'};overflow:hidden;word-wrap:break-word;display:flex;align-items:${obj.valign === 'center' ? 'center' : (obj.valign === 'bottom' ? 'flex-end' : 'flex-start')};"><div style="width:100%;">${html}</div></div>`;
  }

  if (type === 'clipart') {
    const item = CLIPART.find((c) => c.id === obj.clipartId) || CLIPART[0];
    const flip = obj.flipX ? 'transform:scaleX(-1);' : '';
    const shadow = obj.shadow ? 'filter:drop-shadow(0 6px 12px rgba(0,0,0,0.24));' : '';
    return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;${flip}${shadow}">${item.svg.replace('<svg ', '<svg style="width:100%;height:100%;display:block;" ')}</div>`;
  }

  if (type === 'icon') {
    const badge = obj.badge || 'none';
    const bg = badge === 'none' ? 'transparent' : (obj.badgeFill || '#f3e8ff');
    const radius = badge === 'circle' ? '50%' : (badge === 'rounded' ? '22%' : '0');
    const pad = badge === 'none' ? '0' : '18%';
    const shadow = obj.shadow ? 'filter:drop-shadow(0 4px 10px rgba(0,0,0,0.2));' : '';
    return `<div style="width:100%;height:100%;background:${bg};border-radius:${radius};padding:${pad};display:flex;align-items:center;justify-content:center;${shadow}">${renderVectorIconSvg(obj.iconId || 'sparkles', obj.color || '#6d28d9')}</div>`;
  }

  if (type === 'wordart') {
    return `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;">${renderWordArtSvg(obj)}</div>`;
  }

  return '';
}

export function renderPageObjectsLayerHtml(page, { interactive = false, selectedObjId = null } = {}) {
  const objects = Array.isArray(page?.objects) ? page.objects : [];
  if (!objects.length) return '';

  const sorted = [...objects].sort((a, b) => (a.z ?? 1) - (b.z ?? 1));
  const itemsHtml = sorted.map((obj, idx) => {
    const x = Number(obj.x) || 15;
    const y = Number(obj.y) || 20;
    const w = Math.max(4, Number(obj.w) || 28);
    const h = Math.max(4, Number(obj.h) || 20);
    const rot = Number(obj.rotation) || 0;
    const op = obj.opacity ?? 1;
    const z = obj.z ?? (idx + 1);
    const isSel = interactive && obj.id === selectedObjId;
    const cls = `seotes-obj obj-${obj.type}${interactive ? ' interactive' : ''}${isSel ? ' selected' : ''}${obj.locked ? ' locked' : ''}`;
    const handles = isSel && !obj.locked ? `
      <div class="obj-rot-handle" data-handle="rot" title="Drag to rotate">↻</div>
      <div class="obj-handle nw" data-handle="nw"></div>
      <div class="obj-handle ne" data-handle="ne"></div>
      <div class="obj-handle sw" data-handle="sw"></div>
      <div class="obj-handle se" data-handle="se"></div>
      <div class="obj-handle n" data-handle="n"></div>
      <div class="obj-handle s" data-handle="s"></div>
      <div class="obj-handle w" data-handle="w"></div>
      <div class="obj-handle e" data-handle="e"></div>
    ` : '';

    return `<div class="${cls}" data-obj-id="${escapeHtml(obj.id)}" data-obj-type="${escapeHtml(obj.type)}"
      style="position:absolute;left:${x}%;top:${y}%;width:${w}%;height:${h}%;transform:rotate(${rot}deg);opacity:${op};z-index:${z};box-sizing:border-box;">
      ${renderSingleObjectInnerHtml(obj)}
      ${handles}
    </div>`;
  }).join('');

  const hasSel = interactive && !!selectedObjId && objects.some((o) => o.id === selectedObjId);
  return `<div class="page-objects-layer${hasSel ? ' has-selection' : ''}" style="position:absolute;inset:0;pointer-events:none;z-index:12;${hasSel ? 'overflow:visible;' : 'overflow:hidden;'}">${itemsHtml}</div>`;
}

// Attach smooth drag-to-move, resize, and rotate listeners in Editor mode
export function bindInteractiveObjects(canvasRoot, { getBook, getZoom, onSelect, onMutate, onDoubleClick }) {
  canvasRoot.querySelectorAll('.seotes-obj.interactive').forEach((el) => {
    const pageEl = el.closest('.book-page');
    if (!pageEl) return;
    const pageIdx = Number(pageEl.dataset.idx);
    const objId = el.dataset.objId;

    el.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      onDoubleClick?.(pageIdx, objId);
    });

    el.addEventListener('mousedown', (e) => {
      // Allow clicking handle or object body
      e.stopPropagation();
      const book = getBook();
      const page = book.pages[pageIdx];
      const obj = page?.objects?.find((o) => o.id === objId);
      if (!obj) return;

      const handleEl = e.target.closest('[data-handle]');
      const action = handleEl ? handleEl.dataset.handle : 'move';
      onSelect(pageIdx, objId);

      if (obj.locked) return;
      e.preventDefault();

      const pageRect = pageEl.getBoundingClientRect();
      const startX = e.clientX;
      const startY = e.clientY;
      const orig = { x: obj.x, y: obj.y, w: obj.w, h: obj.h, rotation: obj.rotation || 0 };
      let changed = false;

      // Center coordinates for rotation math
      const objRect = el.getBoundingClientRect();
      const cx = objRect.left + objRect.width / 2;
      const cy = objRect.top + objRect.height / 2;
      const startAngle = Math.atan2(startY - cy, startX - cx);

      const onMove = (ev) => {
        changed = true;
        const dxPct = ((ev.clientX - startX) / pageRect.width) * 100;
        const dyPct = ((ev.clientY - startY) / pageRect.height) * 100;

        if (action === 'move') {
          let nx = orig.x + dxPct;
          let ny = orig.y + dyPct;
          // Gentle center snap guide!
          if (Math.abs((nx + orig.w / 2) - 50) < 1.3) nx = 50 - orig.w / 2;
          if (Math.abs((ny + orig.h / 2) - 50) < 1.3) ny = 50 - orig.h / 2;
          obj.x = Math.round(nx * 10) / 10;
          obj.y = Math.round(ny * 10) / 10;
          el.style.left = `${obj.x}%`;
          el.style.top = `${obj.y}%`;
        } else if (action === 'rot') {
          const curAngle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
          let deg = orig.rotation + ((curAngle - startAngle) * 180) / Math.PI;
          if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
          obj.rotation = Math.round(deg);
          el.style.transform = `rotate(${obj.rotation}deg)`;
        } else {
          let nx = orig.x, ny = orig.y, nw = orig.w, nh = orig.h;
          if (action.includes('e')) nw = Math.max(5, orig.w + dxPct);
          if (action.includes('s')) nh = Math.max(5, orig.h + dyPct);
          if (action.includes('w')) {
            nw = Math.max(5, orig.w - dxPct);
            nx = orig.x + (orig.w - nw);
          }
          if (action.includes('n')) {
            nh = Math.max(5, orig.h - dyPct);
            ny = orig.y + (orig.h - nh);
          }
          if (ev.shiftKey && orig.h > 0) {
            const ratio = orig.w / orig.h;
            nh = Math.max(5, nw / ratio);
          }
          obj.x = Math.round(nx * 10) / 10;
          obj.y = Math.round(ny * 10) / 10;
          obj.w = Math.round(nw * 10) / 10;
          obj.h = Math.round(nh * 10) / 10;
          el.style.left = `${obj.x}%`;
          el.style.top = `${obj.y}%`;
          el.style.width = `${obj.w}%`;
          el.style.height = `${obj.h}%`;
        }
      };

      const onUp = () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        if (changed) onMutate(pageIdx, objId);
      };

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    });
  });
}
