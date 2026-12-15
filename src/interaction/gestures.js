import { $, showToast } from '../utils/dom.js';
import { clamp } from '../utils/math.js';
import { defaultRegion, selected, selection, setSingleSelection, state } from '../state/store.js';
import { pushHistory } from '../state/history.js';
import { selectRegion, setTool } from '../state/actions.js';
import { canvas, canvasPoint, source } from '../engine/canvas.js';
import { requestRender } from '../engine/renderer.js';
import {
  clearSnapGuides,
  showSnapGuide,
  updateCoords,
  updateDraft,
} from '../ui/overlays.js';
import { syncInspector } from '../ui/inspector.js';

function snapMovedRegion(r, imageMode = false) {
  clearSnapGuides();
  const enabled = imageMode ? $('#imageSnapEnabled').checked : $('#snapEnabled').checked;
  if (!enabled) return;

  const targetsX = new Set([0, source.width / 2, source.width]);
  const targetsY = new Set([0, source.height / 2, source.height]);

  state.regions
    .filter((item) => item.id !== r.id && item.visible)
    .forEach((item) => {
      targetsX.add(item.x);
      targetsX.add(item.x + item.w / 2);
      targetsX.add(item.x + item.w);
      targetsY.add(item.y);
      targetsY.add(item.y + item.h / 2);
      targetsY.add(item.y + item.h);
    });

  const threshold = 7 / Math.max(0.01, canvas.getBoundingClientRect().width / source.width);
  const findSnap = (position, size, targets) => {
    let best = { distance: Infinity, delta: 0, target: 0 };
    targets.forEach((target) => {
      [position, position + size / 2, position + size].forEach((anchor) => {
        const delta = target - anchor;
        const distance = Math.abs(delta);
        if (distance < best.distance) best = { distance, delta, target };
      });
    });
    return best;
  };

  const sx = findSnap(r.x, r.w, targetsX);
  const sy = findSnap(r.y, r.h, targetsY);
  if (sx.distance <= threshold) {
    r.x += sx.delta;
    showSnapGuide('x', sx.target);
  }
  if (sy.distance <= threshold) {
    r.y += sy.delta;
    showSnapGuide('y', sy.target);
  }
}

function onGestureMove(e) {
  const { gesture } = state;
  if (!gesture) return;
  const p = canvasPoint(e, gesture.type === 'draw');

  if (gesture.type === 'draw') {
    gesture.current = p;
    updateDraft();
    updateCoords(p);
    requestRender();
    return;
  }

  const r = selected();
  if (!r) return;

  if (gesture.type === 'rotate') {
    const angle = Math.atan2(p.y - gesture.center.y, p.x - gesture.center.x);
    let degrees = gesture.original.rotation + ((angle - gesture.startAngle) * 180) / Math.PI;
    if (e.shiftKey) degrees = Math.round(degrees / 15) * 15;
    r.rotation = ((((degrees + 180) % 360) + 360) % 360) - 180;
    updateCoords(p);
    requestRender();
    return;
  }

  const dx = p.x - gesture.start.x;
  const dy = p.y - gesture.start.y;
  const o = gesture.original;

  if (gesture.type === 'move') {
    const items = gesture.originals || [o];
    if (items.length === 1 && items[0].kind === 'image') {
      const original = items[0];
      const item = state.regions.find((region) => region.id === original.id);
      item.x = clamp(original.x + dx, -item.w + 24, source.width - 24);
      item.y = clamp(original.y + dy, -item.h + 24, source.height - 24);
      snapMovedRegion(r, true);
    } else {
      const minX = Math.min(...items.map((item) => item.x));
      const minY = Math.min(...items.map((item) => item.y));
      const maxX = Math.max(...items.map((item) => item.x + item.w));
      const maxY = Math.max(...items.map((item) => item.y + item.h));
      const mx = clamp(dx, -minX, source.width - maxX);
      const my = clamp(dy, -minY, source.height - maxY);

      items.forEach((original) => {
        const item = state.regions.find((region) => region.id === original.id);
        if (item) {
          item.x = original.x + mx;
          item.y = original.y + my;
        }
      });

      if (items.length === 1) snapMovedRegion(r);
      else clearSnapGuides();
    }
  } else if (gesture.type === 'resize') {
    const d = gesture.dir;
    const overflow = r.kind === 'image';
    const theta = ((r.rotation || 0) * Math.PI) / 180;
    const ldx = dx * Math.cos(theta) + dy * Math.sin(theta);
    const ldy = -dx * Math.sin(theta) + dy * Math.cos(theta);

    let x1 = o.x;
    let y1 = o.y;
    let x2 = o.x + o.w;
    let y2 = o.y + o.h;

    if (d.includes('w')) x1 = overflow ? Math.min(o.x + ldx, x2 - 20) : clamp(o.x + ldx, 0, x2 - 20);
    if (d.includes('e')) x2 = overflow ? Math.max(o.x + o.w + ldx, x1 + 20) : clamp(o.x + o.w + ldx, x1 + 20, source.width);
    if (d.includes('n')) y1 = overflow ? Math.min(o.y + ldy, y2 - 20) : clamp(o.y + ldy, 0, y2 - 20);
    if (d.includes('s')) y2 = overflow ? Math.max(o.y + o.h + ldy, y1 + 20) : clamp(o.y + o.h + ldy, y1 + 20, source.height);

    if (e.shiftKey && d.length === 2) {
      const sx = (x2 - x1) / o.w;
      const sy = (y2 - y1) / o.h;
      let scale = Math.abs(sx - 1) > Math.abs(sy - 1) ? sx : sy;
      scale = Math.max(scale, 20 / o.w, 20 / o.h);
      const anchorX = d.includes('w') ? o.x + o.w : o.x;
      const anchorY = d.includes('n') ? o.y + o.h : o.y;

      if (!overflow) {
        const maxW = d.includes('w') ? anchorX : source.width - anchorX;
        const maxH = d.includes('n') ? anchorY : source.height - anchorY;
        scale = Math.min(scale, maxW / o.w, maxH / o.h);
      }

      const width = o.w * scale;
      const height = o.h * scale;
      if (d.includes('w')) {
        x2 = anchorX;
        x1 = anchorX - width;
      } else {
        x1 = anchorX;
        x2 = anchorX + width;
      }
      if (d.includes('n')) {
        y2 = anchorY;
        y1 = anchorY - height;
      } else {
        y1 = anchorY;
        y2 = anchorY + height;
      }
    }

    r.x = x1;
    r.y = y1;
    r.w = x2 - x1;
    r.h = y2 - y1;
  }

  updateCoords(p);
  requestRender();
}

function endGesture(e) {
  window.removeEventListener('pointermove', onGestureMove);
  const { gesture } = state;
  if (!gesture) return;

  if (gesture.type === 'draw') {
    const p = canvasPoint(e);
    const a = gesture.start;
    const b = gesture.current || p;
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const w = Math.abs(a.x - b.x);
    const h = Math.abs(a.y - b.y);
    $('.draft-box')?.remove();

    if (w > 12 && h > 12) {
      const r = defaultRegion(x, y, w, h);
      r.size = clamp(Math.round(Math.min(source.width, source.height) / 150), 4, 14);
      state.regions.push(r);
      setSingleSelection(r.id);
      setTool('select');
      showToast(`DX${String(r.id).padStart(2, '0')} 区域已建立`);
    } else if (state.history.length) {
      state.history.pop();
    }
  }

  state.gesture = null;
  clearSnapGuides();
  syncInspector();
  requestRender();
}

export function startRegionGesture(e) {
  if (e.button !== 0) return;
  e.stopPropagation();
  e.preventDefault();

  const el = e.currentTarget;
  const id = Number(el.dataset.id);
  const p = canvasPoint(e);
  const targetLayer = state.regions.find((region) => region.id === id);
  if (targetLayer?.locked) return;

  if (state.tool === 'marquee' && !e.target.dataset.dir && !e.target.dataset.rotate) {
    pushHistory();
    state.gesture = { type: 'draw', start: p, current: p };
    window.addEventListener('pointermove', onGestureMove);
    window.addEventListener('pointerup', endGesture, { once: true });
    return;
  }

  const resizing = !!e.target.dataset.dir;
  const rotating = !!e.target.dataset.rotate;
  selectRegion(id, e.shiftKey && !resizing && !rotating);
  if (e.shiftKey && !resizing && !rotating) return;

  const r = selected();
  if (!r || (r.kind === 'pattern' && r.fullCanvas)) return;

  const dir = e.target.dataset.dir;
  pushHistory();
  const center = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  state.gesture = {
    type: rotating ? 'rotate' : dir ? 'resize' : 'move',
    dir,
    start: p,
    original: { ...r },
    originals: selection().map((item) => ({ ...item })),
    center,
    startAngle: Math.atan2(p.y - center.y, p.x - center.x),
  };

  window.addEventListener('pointermove', onGestureMove);
  window.addEventListener('pointerup', endGesture, { once: true });
}

export function initCanvasPointerEvents() {
  canvas.addEventListener('pointerdown', (e) => {
    if (state.tool !== 'marquee' || e.button !== 0) return;
    e.preventDefault();
    pushHistory();
    state.gesture = { type: 'draw', start: canvasPoint(e), current: canvasPoint(e) };
    window.addEventListener('pointermove', onGestureMove);
    window.addEventListener('pointerup', endGesture, { once: true });
  });

  canvas.addEventListener('pointermove', (e) => updateCoords(canvasPoint(e)));
}
