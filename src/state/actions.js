import { $, showToast } from '../utils/dom.js';
import { clamp } from '../utils/math.js';
import { canvas, resizeBase, source } from '../engine/canvas.js';
import { fitTextDimensions, requestRender } from '../engine/renderer.js';
import { updateRegionBoxes } from '../ui/overlays.js';
import { syncInspector } from '../ui/inspector.js';
import { pushHistory } from './history.js';
import {
  defaultImage,
  defaultPattern,
  defaultText,
  layerName,
  nextId,
  selected,
  selection,
  setSingleSelection,
  state,
} from './store.js';

export function selectRegion(id, additive = false) {
  const target = state.regions.find((r) => r.id === id);
  const primary = selected();
  if (additive && target?.kind === 'effect' && primary?.kind === 'effect') {
    if (state.selectedIds.has(id) && state.selectedIds.size > 1) {
      state.selectedIds.delete(id);
    } else {
      state.selectedIds.add(id);
    }
    state.selectedId = state.selectedIds.has(id) ? id : [...state.selectedIds].at(-1);
  } else {
    setSingleSelection(id);
  }
  state.inspectorMode = 'layer';
  syncInspector();
  updateRegionBoxes();
}

export function setTool(next) {
  state.tool = next;
  $('#selectTool').classList.toggle('active', next === 'select');
  $('#marqueeTool').classList.toggle('active', next === 'marquee');
  canvas.classList.toggle('marquee', next === 'marquee');
  const status = $('#statusText');
  if (status) {
    status.textContent = next === 'marquee'
      ? 'DRAW · 在画布上拖动以建立新效果区域'
      : 'READY · 拖动区域移动，拖动边缘缩放';
  }
}

export function deleteRegion() {
  const chosen = selection();
  if (!chosen.length) return;
  pushHistory();
  state.regions = state.regions.filter((item) => !state.selectedIds.has(item.id));
  setSingleSelection(state.regions.at(-1)?.id ?? null);
  syncInspector();
  requestRender();
  showToast(`已删除 ${chosen.length} 个图层`);
}

export function duplicateRegion() {
  const originals = selection();
  if (!originals.length) return;
  pushHistory();
  const copies = [];
  originals.forEach((r) => {
    const isFull = r.kind === 'pattern' && r.fullCanvas;
    const copy = {
      ...r,
      id: nextId(),
      x: isFull ? 0 : clamp(r.x + 24, 0, Math.max(0, source.width - r.w)),
      y: isFull ? 0 : clamp(r.y + 24, 0, Math.max(0, source.height - r.h)),
    };
    state.regions.push(copy);
    copies.push(copy);
  });
  state.selectedIds = new Set(copies.map((r) => r.id));
  state.selectedId = copies.at(-1).id;
  syncInspector();
  requestRender();
  showToast(`已复制 ${copies.length} 个图层`);
}

export function moveLayer(direction) {
  const index = state.regions.findIndex((r) => r.id === state.selectedId);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= state.regions.length) return;
  pushHistory();
  [state.regions[index], state.regions[next]] = [state.regions[next], state.regions[index]];
  syncInspector();
  requestRender();
}

export function applyCanvasSize(targetW, targetH, preset = 'custom') {
  const w = clamp(Math.round(Number(targetW) || canvas.width), 120, 4096);
  const h = clamp(Math.round(Number(targetH) || canvas.height), 120, 4096);
  const oldW = canvas.width;
  const oldH = canvas.height;
  if (!w || !h || !oldW || !oldH) return;

  pushHistory();
  const sx = w / oldW;
  const sy = h / oldH;
  const ss = Math.min(sx, sy);

  state.regions.forEach((r) => {
    if (r.kind === 'pattern' && r.fullCanvas) {
      r.x = 0;
      r.y = 0;
      r.w = w;
      r.h = h;
      return;
    }

    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    const newCx = (cx / oldW) * w;
    const newCy = (cy / oldH) * h;

    if (r.kind === 'image') {
      // Preserve exact image aspect ratio without stretching
      r.w *= ss;
      r.h *= ss;
      r.x = clamp(newCx - r.w / 2, -r.w + 24, w - 24);
      r.y = clamp(newCy - r.h / 2, -r.h + 24, h - 24);
    } else if (r.kind === 'text') {
      r.fontSize = Math.max(10, r.fontSize * ss);
      r.w *= ss;
      r.h *= ss;
      r.x = clamp(newCx - r.w / 2, 0, Math.max(0, w - r.w));
      r.y = clamp(newCy - r.h / 2, 0, Math.max(0, h - r.h));
      fitTextDimensions(r);
    } else {
      // Keep effect & local pattern boxes undistorted (e.g. circles stay circular)
      r.w = clamp(r.w * ss, 20, w);
      r.h = clamp(r.h * ss, 20, h);
      r.x = clamp(newCx - r.w / 2, 0, Math.max(0, w - r.w));
      r.y = clamp(newCy - r.h / 2, 0, Math.max(0, h - r.h));
    }
  });

  state.canvasSettings.preset = preset;
  resizeBase(w, h);
  syncInspector();
  requestRender();
  showToast(`画布已调整为 ${w} × ${h}`);
}

export function applyCanvasPreset(button) {
  const w = Number(button.dataset.width) || canvas.width;
  const h = Number(button.dataset.height) || canvas.height;
  applyCanvasSize(w, h, button.dataset.preset);
}

export function addPatternLayer(patternType = 'grid', fullCanvas = false) {
  pushHistory();
  const r = defaultPattern(canvas.width, canvas.height, patternType, fullCanvas);
  state.regions.push(r);
  setSingleSelection(r.id);
  state.inspectorMode = 'layer';
  setTool('select');
  syncInspector();
  requestRender();
  showToast(`PT${String(r.id).padStart(2, '0')} ${layerName(r)}纹理层已添加`);
}

export function addTextLayer() {
  pushHistory();
  const r = defaultText(canvas.width, canvas.height);
  fitTextDimensions(r);
  state.regions.push(r);
  setSingleSelection(r.id);
  state.inspectorMode = 'layer';
  setTool('select');
  syncInspector();
  requestRender();
  document.fonts?.ready.then(() => {
    fitTextDimensions(r);
    syncInspector();
    requestRender();
  });
  showToast(`TX${String(r.id).padStart(2, '0')} 文字图层已添加`);
}

export function addAssetFiles(files) {
  const list = [...files].filter((file) => file.type.startsWith('image/'));
  if (!list.length) return showToast('请选择图片素材');
  pushHistory();

  list.forEach((file, index) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const asset = document.createElement('canvas');
      asset.width = img.naturalWidth;
      asset.height = img.naturalHeight;
      asset.getContext('2d').drawImage(img, 0, 0);

      const assetId = ++state.assetSequence;
      state.assets.set(assetId, asset);
      const r = defaultImage(canvas.width, canvas.height, assetId, file.name, asset.width, asset.height);
      const offset = (state.regions.filter((item) => item.kind === 'image').length - 1) * 20;
      r.x = clamp(r.x + offset, 0, Math.max(0, canvas.width - r.w));
      r.y = clamp(r.y + offset, 0, Math.max(0, canvas.height - r.h));

      state.regions.push(r);
      setSingleSelection(r.id);
      state.inspectorMode = 'layer';
      syncInspector();
      requestRender();
      URL.revokeObjectURL(url);
      if (index === list.length - 1) {
        showToast(`已导入 ${list.length} 个图片图层`);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast(`无法读取 ${file.name}`);
    };
    img.src = url;
  });
}
