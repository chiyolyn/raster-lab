import { $ } from '../utils/dom.js';
import { clamp } from '../utils/math.js';
import { selected, selection } from '../state/store.js';
import { pushHistory, undo } from '../state/history.js';
import {
  addAssetFiles,
  addPatternLayer,
  addTextLayer,
  deleteRegion,
  duplicateRegion,
  setTool,
} from '../state/actions.js';
import { source } from '../engine/canvas.js';
import { requestRender } from '../engine/renderer.js';
import { syncInspector } from '../ui/inspector.js';

export function initGlobalInteractions() {
  const viewport = $('#viewport');

  viewport.addEventListener('dragover', (e) => {
    e.preventDefault();
    $('#dropHint').classList.add('show');
  });
  viewport.addEventListener('dragleave', (e) => {
    if (!viewport.contains(e.relatedTarget)) $('#dropHint').classList.remove('show');
  });
  viewport.addEventListener('drop', (e) => {
    e.preventDefault();
    $('#dropHint').classList.remove('show');
    addAssetFiles(e.dataTransfer.files);
  });

  window.addEventListener('paste', (e) => {
    if (e.clipboardData.files.length) addAssetFiles(e.clipboardData.files);
  });

  window.addEventListener('keydown', (e) => {
    const editing = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (editing) return;

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo(syncInspector);
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
      e.preventDefault();
      duplicateRegion();
      return;
    }
    if (e.key.toLowerCase() === 'v') setTool('select');
    if (e.key.toLowerCase() === 'm') setTool('marquee');
    if (e.key.toLowerCase() === 'p') addPatternLayer('grid', false);
    if (e.key.toLowerCase() === 't') addTextLayer();
    if (e.key === 'Delete' || e.key === 'Backspace') deleteRegion();

    if (e.key.startsWith('Arrow') && selected()) {
      const items = selection().filter((item) => !item.locked && !(item.kind === 'pattern' && item.fullCanvas));
      if (!items.length) return;
      e.preventDefault();
      pushHistory();
      const step = e.shiftKey ? 10 : 1;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      if (e.key === 'ArrowRight') dx = step;
      if (e.key === 'ArrowUp') dy = -step;
      if (e.key === 'ArrowDown') dy = step;

      if (items.length === 1 && items[0].kind === 'image') {
        const item = items[0];
        item.x = clamp(item.x + dx, -item.w + 24, source.width - 24);
        item.y = clamp(item.y + dy, -item.h + 24, source.height - 24);
      } else {
        const minX = Math.min(...items.map((item) => item.x));
        const minY = Math.min(...items.map((item) => item.y));
        const maxX = Math.max(...items.map((item) => item.x + item.w));
        const maxY = Math.max(...items.map((item) => item.y + item.h));
        dx = clamp(dx, -minX, source.width - maxX);
        dy = clamp(dy, -minY, source.height - maxY);
        items.forEach((item) => {
          item.x += dx;
          item.y += dy;
        });
      }

      syncInspector();
      requestRender();
    }
  });
}
