import { showToast } from '../utils/dom.js';
import { canvas, redrawBase, resizeBase } from '../engine/canvas.js';
import { requestRender } from '../engine/renderer.js';
import { state } from './store.js';

const MAX_HISTORY = 30;

export function pushHistory() {
  state.history.push(
    JSON.stringify({
      regions: state.regions,
      selectedId: state.selectedId,
      selectedIds: [...state.selectedIds],
      settings: state.canvasSettings,
      width: canvas.width,
      height: canvas.height,
    }),
  );
  if (state.history.length > MAX_HISTORY) {
    state.history.shift();
  }
}

export function undo(syncInspector) {
  if (!state.history.length) return showToast('没有可撤销的操作');
  const snapshot = JSON.parse(state.history.pop());
  state.regions = snapshot.regions;
  state.selectedId = snapshot.selectedId;
  state.selectedIds = new Set(snapshot.selectedIds || [snapshot.selectedId]);

  if (snapshot.settings) {
    Object.assign(state.canvasSettings, snapshot.settings);
  }
  if (snapshot.width && (snapshot.width !== canvas.width || snapshot.height !== canvas.height)) {
    resizeBase(snapshot.width, snapshot.height);
  } else {
    redrawBase();
  }

  syncInspector();
  requestRender();
  showToast('已撤销上一步');
}
