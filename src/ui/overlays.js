import { $, $$ } from '../utils/dom.js';
import { layerName, layerPrefix, state } from '../state/store.js';
import { source } from '../engine/canvas.js';

let regionPointerDownHandler = () => {};
export function setRegionPointerDownHandler(fn) {
  regionPointerDownHandler = fn;
}

export function updateDraft() {
  const { gesture } = state;
  if (!gesture || gesture.type !== 'draw') return;
  let el = $('.draft-box');
  if (!el) {
    el = document.createElement('div');
    el.className = 'draft-box';
    $('#regionLayer').appendChild(el);
  }
  const p = gesture.current || gesture.start;
  const a = gesture.start;
  el.style.left = `${(Math.min(a.x, p.x) / source.width) * 100}%`;
  el.style.top = `${(Math.min(a.y, p.y) / source.height) * 100}%`;
  el.style.width = `${(Math.abs(a.x - p.x) / source.width) * 100}%`;
  el.style.height = `${(Math.abs(a.y - p.y) / source.height) * 100}%`;
}

export function clearSnapGuides() {
  $$('.snap-guide').forEach((el) => el.remove());
}

export function showSnapGuide(axis, value) {
  const guide = document.createElement('div');
  guide.className = `snap-guide ${axis}`;
  const total = axis === 'x' ? source.width : source.height;
  guide.style[axis === 'x' ? 'left' : 'top'] = `${(value / total) * 100}%`;
  $('#regionLayer').appendChild(guide);
}

export function updateCoords(p) {
  const el = $('#coords');
  if (el) el.innerHTML = `X ${String(Math.round(p.x)).padStart(4, '0')} &nbsp; Y ${String(Math.round(p.y)).padStart(4, '0')}`;
}

export function updateRegionBoxes() {
  const layer = $('#regionLayer');
  const existing = new Map($$('.region-box').map((el) => [Number(el.dataset.id), el]));

  state.regions.forEach((r, index) => {
    let el = existing.get(r.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'region-box';
      el.dataset.id = r.id;
      el.innerHTML = `<div class="region-meta"><i></i><span></span></div><span class="rotate-handle" data-rotate="1" title="拖动旋转 · Shift 15°"></span>${['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map((d) => `<span class="handle" data-dir="${d}"></span>`).join('')}`;
      el.addEventListener('pointerdown', (e) => regionPointerDownHandler(e));
      layer.appendChild(el);
    }

    el.style.left = `${(r.x / source.width) * 100}%`;
    el.style.top = `${(r.y / source.height) * 100}%`;
    el.style.width = `${(r.w / source.width) * 100}%`;
    el.style.height = `${(r.h / source.height) * 100}%`;
    el.style.display = r.visible && !state.comparing && !state.previewMode && state.inspectorMode === 'layer' ? '' : 'none';
    el.style.zIndex = index + 1;
    el.style.transform = r.rotation ? `rotate(${r.rotation}deg)` : '';
    el.style.pointerEvents = r.locked ? 'none' : 'auto';

    el.classList.toggle('locked', !!r.locked);
    el.classList.toggle('full-canvas', r.kind === 'pattern' && !!r.fullCanvas);
    el.classList.toggle('selected', state.selectedIds.has(r.id));
    el.classList.toggle('primary', r.id === state.selectedId);
    el.classList.toggle('effect-region', r.kind === 'effect');
    el.classList.toggle('pattern-region', r.kind === 'pattern');
    el.classList.toggle('text-region', r.kind === 'text');
    el.classList.toggle('image-region', r.kind === 'image');

    const prefix = layerPrefix(r);
    const displayName = window.__rasterI18n ? window.__rasterI18n.layerName(r) : layerName(r);
    el.querySelector('.region-meta span').textContent = `${prefix}${String(r.id).padStart(2, '0')} / ${displayName}`;
    existing.delete(r.id);
  });

  existing.forEach((el) => el.remove());
  if (state.gesture?.type === 'draw') updateDraft();
}
