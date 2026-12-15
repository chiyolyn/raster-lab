import { $, $$, escapeHtml, showToast } from '../utils/dom.js';
import { layerName, layerPrefix, layerSubtitle, setSingleSelection, state } from '../state/store.js';
import { pushHistory } from '../state/history.js';
import { requestRender } from '../engine/renderer.js';

const DRAG_GRIP_SVG = '<svg viewBox="0 0 12 16" aria-hidden="true"><path d="M4 3.5h1M7 3.5h1M4 8h1M7 8h1M4 12.5h1M7 12.5h1"/></svg>';
const LOCK_CLOSED_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7.2" width="9" height="6.3"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 5 0v2M8 9.8v1.4"/></svg>';
const LOCK_OPEN_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7.2" width="9" height="6.3"/><path d="M5.5 7.2V5.2a2.5 2.5 0 0 1 4.8-1"/></svg>';
const EYE_OPEN_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.8 8c1.6-2.8 3.7-4.2 6.2-4.2S12.6 5.2 14.2 8c-1.6 2.8-3.7 4.2-6.2 4.2S3.4 10.8 1.8 8Z"/><circle cx="8" cy="8" r="1.8"/></svg>';
const EYE_OFF_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.2 2.2 13.8 13.8M6.5 4c.5-.1 1-.2 1.5-.2 2.5 0 4.6 1.4 6.2 4.2-.6 1-1.3 1.9-2.1 2.5M9.5 12c-.5.1-1 .2-1.5.2-2.5 0-4.6-1.4-6.2-4.2.7-1.2 1.6-2.2 2.6-2.8"/></svg>';

let containerBound = false;
let latestSyncInspector = () => {};

function clearDragIndicators() {
  $$('.layer-item').forEach((el) => el.classList.remove('drag-over', 'drag-over-bottom'));
}

function getDropSlot(clientY, sourceId) {
  const otherItems = $$('.layer-item').filter((el) => Number(el.dataset.layerId) !== sourceId);
  let insertVisualPos = otherItems.length;
  for (let i = 0; i < otherItems.length; i++) {
    const rect = otherItems[i].getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      insertVisualPos = i;
      break;
    }
  }
  return { otherItems, insertVisualPos };
}

function bindLayerContainerDrop() {
  if (containerBound) return;
  const scrollContainer = $('.layers-scroll');
  if (!scrollContainer) return;
  containerBound = true;

  scrollContainer.addEventListener('dragover', (e) => {
    if (!state.dragLayerId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    clearDragIndicators();

    const { otherItems, insertVisualPos } = getDropSlot(e.clientY, state.dragLayerId);
    if (!otherItems.length) return;
    if (insertVisualPos < otherItems.length) {
      otherItems[insertVisualPos].classList.add('drag-over');
    } else {
      otherItems[otherItems.length - 1].classList.add('drag-over-bottom');
    }
  });

  scrollContainer.addEventListener('dragleave', (e) => {
    if (!scrollContainer.contains(e.relatedTarget)) {
      clearDragIndicators();
    }
  });

  scrollContainer.addEventListener('drop', (e) => {
    e.preventDefault();
    clearDragIndicators();
    const sourceId = state.dragLayerId || Number(e.dataTransfer.getData('text/plain'));
    if (!sourceId) return;

    const visualOrder = [...state.regions].reverse();
    const draggedLayer = visualOrder.find((layer) => layer.id === sourceId);
    if (!draggedLayer) return;

    const { insertVisualPos } = getDropSlot(e.clientY, sourceId);
    const remaining = visualOrder.filter((layer) => layer.id !== sourceId);
    remaining.splice(insertVisualPos, 0, draggedLayer);

    const nextRegions = remaining.reverse();
    const changed = nextRegions.some((layer, idx) => layer.id !== state.regions[idx]?.id);
    if (!changed) return;

    pushHistory();
    state.regions = nextRegions;
    setSingleSelection(sourceId);
    state.inspectorMode = 'layer';
    latestSyncInspector();
    requestRender();
    showToast(window.__rasterI18n?.t('toastLayerReordered') || '图层顺序已更新');
  });
}

export function renderLayers({ selectRegion, syncInspector }) {
  latestSyncInspector = syncInspector;
  bindLayerContainerDrop();

  const list = $('#layerList');
  list.innerHTML = '';
  const useV2Icons = !!document.getElementById('themeToggleBtn');
  const i18n = window.__rasterI18n;

  [...state.regions].reverse().forEach((r) => {
    const item = document.createElement('div');
    item.className = `layer-item ${state.selectedIds.has(r.id) ? 'active' : ''} ${r.locked ? 'locked' : ''}`;
    item.dataset.kind = r.kind || 'effect';
    item.dataset.layerId = String(r.id);
    const prefix = layerPrefix(r);
    const displayName = i18n ? i18n.layerName(r) : layerName(r);

    if (useV2Icons) {
      const dragTitle = i18n ? i18n.t('dragReorder') : '按住上下拖动排序';
      const lockTitle = r.locked
        ? (i18n ? i18n.t('unlockPos') : '已锁定 · 点击解锁位置')
        : (i18n ? i18n.t('lockPos') : '未锁定 · 点击锁定位置');
      const eyeTitle = r.visible
        ? (i18n ? i18n.t('hideLayer') : '显示中 · 点击隐藏')
        : (i18n ? i18n.t('showLayer') : '已隐藏 · 点击显示');

      item.innerHTML = `
        <span class="drag-handle" title="${escapeHtml(dragTitle)}">${DRAG_GRIP_SVG}</span>
        <span class="layer-num">${prefix}${String(r.id).padStart(2, '0')}</span>
        <div class="layer-name">${escapeHtml(displayName)}<small>${escapeHtml(layerSubtitle(r))}</small></div>
        <button class="lock-btn ${r.locked ? 'locked' : ''}" title="${escapeHtml(lockTitle)}" aria-label="${escapeHtml(lockTitle)}">${r.locked ? LOCK_CLOSED_SVG : LOCK_OPEN_SVG}</button>
        <button class="visibility-btn ${r.visible ? '' : 'hidden-layer'}" title="${escapeHtml(eyeTitle)}" aria-label="${escapeHtml(eyeTitle)}">${r.visible ? EYE_OPEN_SVG : EYE_OFF_SVG}</button>
      `;
    } else {
      item.innerHTML = `<span class="layer-num">${prefix}${String(r.id).padStart(2, '0')}</span><div class="layer-name">${escapeHtml(displayName)}<small>${escapeHtml(layerSubtitle(r))}</small></div><button class="lock-btn ${r.locked ? 'locked' : ''}" title="${r.locked ? '解锁位置' : '锁定位置'}"><span class="lock-glyph"></span></button><button class="visibility-btn ${r.visible ? '' : 'hidden-layer'}" title="显示 / 隐藏">${r.visible ? '◉' : '○'}</button>`;
    }

    item.addEventListener('click', (e) => {
      if (e.target.closest('.drag-handle')) return;
      selectRegion(r.id, e.shiftKey);
    });

    item.querySelector('.lock-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      pushHistory();
      r.locked = !r.locked;
      setSingleSelection(r.id);
      state.inspectorMode = 'layer';
      syncInspector();
      requestRender();
      showToast(r.locked
        ? (i18n ? i18n.t('toastLocked') : '位置、尺寸与旋转已锁定')
        : (i18n ? i18n.t('toastUnlocked') : '图层已解锁'));
    });

    item.querySelector('.visibility-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      pushHistory();
      r.visible = !r.visible;
      syncInspector();
      requestRender();
    });

    item.draggable = true;
    item.addEventListener('dragstart', (e) => {
      state.dragLayerId = r.id;
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(r.id));
    });
    item.addEventListener('dragend', () => {
      state.dragLayerId = null;
      $$('.layer-item').forEach((el) => el.classList.remove('dragging', 'drag-over', 'drag-over-bottom'));
    });

    list.appendChild(item);

    if ((r.kind === 'effect' || r.kind === 'pattern') && r.decorVisible) {
      const child = document.createElement('div');
      child.className = 'layer-child';
      const decorText = i18n ? i18n.t('decorFrameChild') : '└ 装饰框';
      const exportText = i18n ? i18n.t('exporting') : '导出中';
      child.innerHTML = `<span>${escapeHtml(decorText)}</span><small>${escapeHtml(exportText)}</small><button title="${escapeHtml(exportText)}">◉</button>`;
      child.addEventListener('click', () => selectRegion(r.id));
      child.querySelector('button').addEventListener('click', (e) => {
        e.stopPropagation();
        pushHistory();
        r.decorVisible = false;
        setSingleSelection(r.id);
        state.inspectorMode = 'layer';
        syncInspector();
        requestRender();
      });
      list.appendChild(child);
    }
  });

  $('#layerCount').textContent = `${String(state.regions.length).padStart(2, '0')} ${state.regions.length === 1 ? 'LAYER' : 'LAYERS'}`;
}
