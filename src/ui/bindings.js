import { $, $$, showToast } from '../utils/dom.js';
import { clamp } from '../utils/math.js';
import {
  defaultImage,
  defaultPattern,
  defaultRegion,
  defaultText,
  selected,
  selection,
  state,
} from '../state/store.js';
import { pushHistory, undo } from '../state/history.js';
import {
  addAssetFiles,
  addPatternLayer,
  addTextLayer,
  applyCanvasPreset,
  applyCanvasSize,
  deleteRegion,
  duplicateRegion,
  moveLayer,
  selectRegion,
  setTool,
} from '../state/actions.js';
import {
  canvas,
  fitCanvas,
  redrawBase,
  setZoom,
  source,
  updateBackgroundPreview,
} from '../engine/canvas.js';
import { exportPng, fitTextDimensions, requestRender } from '../engine/renderer.js';
import { renderLayers } from './layers.js';
import { syncInspector, updateRangeFill } from './inspector.js';

function bindRange(selector, key, output, format, after) {
  const input = $(selector);
  input.addEventListener('pointerdown', () => {
    if (selected()) pushHistory();
  });
  input.addEventListener('input', () => {
    const r = selected();
    if (!r) return;
    r[key] = Number(input.value);
    $(output).textContent = format(r[key]);
    updateRangeFill(input);
    if (after) after(r);
    requestRender();
  });
  input.addEventListener('keydown', () => {
    if (selected()) pushHistory();
  });
}

function bindGeometry(selector, key) {
  $(selector).addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'effect' || r.locked) return;
    pushHistory();
    const value = Number(e.target.value);
    const targets = ['w', 'h'].includes(key) && state.selectedIds.size > 1
      ? selection().filter((item) => item.kind === 'effect')
      : [r];
    targets.forEach((item) => {
      if (key === 'w') item.w = clamp(value, 20, source.width - item.x);
      if (key === 'h') item.h = clamp(value, 20, source.height - item.y);
      if (key === 'x') item.x = clamp(value, 0, source.width - item.w);
      if (key === 'y') item.y = clamp(value, 0, source.height - item.h);
    });
    syncInspector();
    requestRender();
  });
}

function bindPatternGeometry(selector, key) {
  $(selector).addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'pattern' || r.locked || r.fullCanvas) return;
    pushHistory();
    const value = Number(e.target.value);
    if (key === 'w') r.w = clamp(value, 20, source.width - r.x);
    if (key === 'h') r.h = clamp(value, 20, source.height - r.y);
    if (key === 'x') r.x = clamp(value, 0, source.width - r.w);
    if (key === 'y') r.y = clamp(value, 0, source.height - r.h);
    syncInspector();
    requestRender();
  });
}

function bindImageGeometry(selector, key) {
  $(selector).addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'image' || r.locked) return;
    pushHistory();
    const value = Number(e.target.value);
    if (key === 'w') r.w = Math.max(20, value);
    if (key === 'h') r.h = Math.max(20, value);
    if (key === 'x') r.x = value;
    if (key === 'y') r.y = value;
    r.x = clamp(r.x, -r.w + 24, source.width - 24);
    r.y = clamp(r.y, -r.h + 24, source.height - 24);
    syncInspector();
    requestRender();
  });
}

function bindLayerColor(selector, key, after) {
  $(selector).addEventListener('pointerdown', () => {
    if (selected()) pushHistory();
  });
  $(selector).addEventListener('input', (e) => {
    const r = selected();
    if (!r) return;
    r[key] = e.target.value;
    if (after) after(r);
    requestRender();
  });
}

function bindCanvasRange(selector, key, output, format) {
  const input = $(selector);
  input.addEventListener('pointerdown', pushHistory);
  input.addEventListener('input', () => {
    state.canvasSettings[key] = Number(input.value);
    $(output).textContent = format(state.canvasSettings[key]);
    updateRangeFill(input);
    redrawBase();
    requestRender();
  });
}

function bindBackgroundColor(selector, key) {
  $(selector).addEventListener('pointerdown', pushHistory);
  $(selector).addEventListener('input', (e) => {
    state.canvasSettings[key] = e.target.value;
    redrawBase();
    updateBackgroundPreview();
    requestRender();
  });
}

function initSidebarLayout() {
  const rail = $('#toolRail');
  const railTop = $('#railTop');
  const splitter = $('#railSplitter');

  $$('[data-collapse]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const section = $(`#${trigger.dataset.collapse}`);
      if (!section) return;
      const collapsed = section.classList.toggle('collapsed');
      trigger.setAttribute('aria-expanded', String(!collapsed));
      railTop.style.height = '';
    });
  });

  if (splitter && rail && railTop) {
    let drag = null;

    const onMove = (e) => {
      if (!drag) return;
      const minTop = 68;
      const maxTop = Math.max(minTop, rail.clientHeight - 210);
      const nextHeight = clamp(drag.startHeight + (e.clientY - drag.startY), minTop, maxTop);
      railTop.style.maxHeight = 'none';
      railTop.style.height = `${Math.round(nextHeight)}px`;
    };

    const onUp = () => {
      drag = null;
      splitter.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
    };

    splitter.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      drag = {
        startY: e.clientY,
        startHeight: railTop.getBoundingClientRect().height,
      };
      splitter.classList.add('dragging');
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp, { once: true });
    });

    splitter.addEventListener('dblclick', () => {
      railTop.style.height = '';
      railTop.style.maxHeight = '';
    });
  }
}

export function setPreviewMode(value) {
  state.previewMode = value;
  $('#previewBtn').classList.toggle('active', value);
  $('#previewBtn').textContent = value ? '退出预览' : '预览';
  const status = $('#statusText');
  if (status) {
    status.textContent = value
      ? 'PREVIEW · 编辑选框已隐藏，画面内容保持不变'
      : 'READY · 拖动区域移动，拖动边缘缩放';
  }
  requestRender();
}

export function initUIBindings() {
  initSidebarLayout();

  // Effect ranges
  bindRange('#sizeRange', 'size', '#sizeValue', (v) => `${v} px`);
  bindRange('#thresholdRange', 'threshold', '#thresholdValue', (v) => v);
  bindRange('#contrastRange', 'contrast', '#contrastValue', (v) => `${v}%`);
  bindRange('#shiftRange', 'shift', '#shiftValue', (v) => `${v} px`);
  bindRange('#opacityRange', 'opacity', '#opacityValue', (v) => `${v}%`);
  bindRange('#effectRotationRange', 'rotation', '#effectRotationValue', (v) => `${v}°`);
  bindRange('#decorWidthRange', 'decorWidth', '#decorWidthValue', (v) => `${v} px`);
  bindRange('#decorHandleSizeRange', 'decorHandleSize', '#decorHandleSizeValue', (v) => `${v} px`);

  // Pattern ranges
  bindRange('#patternRotationRange', 'rotation', '#patternRotationValue', (v) => `${v}°`);
  bindRange('#toneAngleRange', 'toneAngle', '#toneAngleValue', (v) => `${v}°`);
  bindRange('#toneGradAngleRange', 'toneGradAngle', '#toneGradAngleValue', (v) => `${v}°`);
  bindRange('#toneGradStartRange', 'toneGradStart', '#toneGradStartValue', (v) => `${v}%`);
  bindRange('#toneGradEndRange', 'toneGradEnd', '#toneGradEndValue', (v) => `${v}%`);
  bindRange('#patternSizeRange', 'size', '#patternSizeValue', (v) => `${v} px`);
  bindRange('#patternDensityRange', 'density', '#patternDensityValue', (v) => `${v}%`);
  bindRange('#patternOpacityRange', 'opacity', '#patternOpacityValue', (v) => `${v}%`);
  bindRange('#patternDecorWidthRange', 'decorWidth', '#patternDecorWidthValue', (v) => `${v} px`);
  bindRange('#patternDecorHandleSizeRange', 'decorHandleSize', '#patternDecorHandleSizeValue', (v) => `${v} px`);

  // Text & image ranges
  bindRange('#fontSizeRange', 'fontSize', '#fontSizeValue', (v) => `${Math.round(v)} px`, fitTextDimensions);
  bindRange('#lineHeightRange', 'lineHeight', '#lineHeightValue', (v) => (v / 100).toFixed(2), (r) => {
    r.lineHeight /= 100;
    fitTextDimensions(r);
  });
  bindRange('#letterSpacingRange', 'letterSpacing', '#letterSpacingValue', (v) => `${v} px`, fitTextDimensions);
  bindRange('#rotationRange', 'rotation', '#rotationValue', (v) => `${v}°`);
  bindRange('#textOpacityRange', 'opacity', '#textOpacityValue', (v) => `${v}%`);
  bindRange('#brightnessRange', 'brightness', '#brightnessValue', (v) => v);
  bindRange('#imageContrastRange', 'contrast', '#imageContrastValue', (v) => `${v}%`);
  bindRange('#imageRotationRange', 'rotation', '#imageRotationValue', (v) => `${v}°`);
  bindRange('#imageOpacityRange', 'opacity', '#imageOpacityValue', (v) => `${v}%`);

  // Effect controls
  $$('.effect-btn[data-effect]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'effect') return;
      pushHistory();
      r.effect = btn.dataset.effect;
      syncInspector();
      requestRender();
    }),
  );

  $$('.shape-btn[data-shape]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r) return;
      pushHistory();
      r.shape = btn.dataset.shape;
      syncInspector();
      requestRender();
    }),
  );

  $$('[data-mask]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'effect') return;
      pushHistory();
      r.mask = btn.dataset.mask;
      syncInspector();
      requestRender();
    }),
  );

  $$('.segment[data-color-mode]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r) return;
      pushHistory();
      r.colorMode = btn.dataset.colorMode;
      syncInspector();
      requestRender();
    }),
  );

  $('#algorithmSelect').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.algorithm = e.target.value;
    syncInspector();
    requestRender();
  });

  $('#transparentBg').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.transparentBg = e.target.checked;
    requestRender();
  });

  $('#decorEnabled').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.decorVisible = e.target.checked;
    syncInspector();
    requestRender();
  });

  ['decorDash', 'decorHandles', 'decorLabel'].forEach((id) =>
    $(`#${id}`).addEventListener('change', (e) => {
      const r = selected();
      if (!r) return;
      pushHistory();
      r[id] = e.target.checked;
      requestRender();
    }),
  );

  $('#decorColor').addEventListener('pointerdown', () => {
    if (selected()) pushHistory();
  });
  $('#decorColor').addEventListener('input', (e) => {
    const r = selected();
    if (r) {
      r.decorColor = e.target.value;
      requestRender();
    }
  });

  $('#decorLabelText').addEventListener('focus', () => {
    if (selected()) pushHistory();
  });
  $('#decorLabelText').addEventListener('input', (e) => {
    const r = selected();
    if (r) {
      r.decorLabelText = e.target.value;
      requestRender();
    }
  });

  // Pattern controls
  $$('[data-pattern]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'pattern') return;
      pushHistory();
      r.patternType = btn.dataset.pattern;
      if (r.patternType === 'screentone' && r.size > 30) r.size = 12;
      if (r.patternType === 'grid' && r.size < 16) r.size = 36;
      syncInspector();
      requestRender();
    }),
  );

  const setPatternFull = (full) => {
    const r = selected();
    if (!r || r.kind !== 'pattern' || r.locked) return;
    pushHistory();
    r.fullCanvas = full;
    if (full) {
      r.x = 0;
      r.y = 0;
      r.w = source.width;
      r.h = source.height;
      r.rotation = 0;
      r.mask = 'rect';
    } else if (r.w >= source.width && r.h >= source.height) {
      r.w = Math.round(source.width * 0.56);
      r.h = Math.round(source.height * 0.42);
      r.x = Math.round((source.width - r.w) / 2);
      r.y = Math.round((source.height - r.h) / 2);
    }
    syncInspector();
    requestRender();
  };

  $('#patternLocalBtn').addEventListener('click', () => setPatternFull(false));
  $('#patternFullBtn').addEventListener('click', () => setPatternFull(true));

  $$('[data-pattern-mask]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'pattern') return;
      pushHistory();
      r.mask = btn.dataset.patternMask;
      syncInspector();
      requestRender();
    }),
  );

  $$('[data-pattern-align]').forEach((button) =>
    button.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'pattern' || r.locked || r.fullCanvas) return;
      pushHistory();
      const mode = button.dataset.patternAlign;
      if (mode === 'left') r.x = 0;
      if (mode === 'right') r.x = source.width - r.w;
      if (mode === 'centerX') r.x = (source.width - r.w) / 2;
      if (mode === 'top') r.y = 0;
      if (mode === 'bottom') r.y = source.height - r.h;
      if (mode === 'centerY') r.y = (source.height - r.h) / 2;
      syncInspector();
      requestRender();
    }),
  );

  $$('[data-grid-style]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'pattern') return;
      pushHistory();
      r.gridStyle = btn.dataset.gridStyle;
      syncInspector();
      requestRender();
    }),
  );

  $$('[data-tone-mode]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const r = selected();
      if (!r || r.kind !== 'pattern') return;
      pushHistory();
      r.toneMode = btn.dataset.toneMode;
      syncInspector();
      requestRender();
    }),
  );

  $('#polkaStagger').addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'pattern') return;
    pushHistory();
    r.polkaStagger = e.target.checked;
    requestRender();
  });

  $('#patternBlend').addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'pattern') return;
    pushHistory();
    r.blend = e.target.value;
    requestRender();
  });

  $('#patternTransparentBg').addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'pattern') return;
    pushHistory();
    r.transparentBg = e.target.checked;
    requestRender();
  });

  bindLayerColor('#patternColor', 'color');
  bindLayerColor('#patternBg', 'bg');
  bindLayerColor('#patternDecorColor', 'decorColor');

  $('#patternDecorEnabled').addEventListener('change', (e) => {
    const r = selected();
    if (!r || r.kind !== 'pattern') return;
    pushHistory();
    r.decorVisible = e.target.checked;
    syncInspector();
    requestRender();
  });

  [
    ['patternDecorDash', 'decorDash'],
    ['patternDecorHandles', 'decorHandles'],
    ['patternDecorLabel', 'decorLabel'],
  ].forEach(([id, key]) =>
    $(`#${id}`).addEventListener('change', (e) => {
      const r = selected();
      if (!r || r.kind !== 'pattern') return;
      pushHistory();
      r[key] = e.target.checked;
      requestRender();
    }),
  );

  $('#patternDecorLabelText').addEventListener('focus', () => {
    if (selected()) pushHistory();
  });
  $('#patternDecorLabelText').addEventListener('input', (e) => {
    const r = selected();
    if (r && r.kind === 'pattern') {
      r.decorLabelText = e.target.value;
      requestRender();
    }
  });

  ['X', 'Y', 'W', 'H'].forEach((name) => bindGeometry(`#region${name}`, name.toLowerCase()));
  ['X', 'Y', 'W', 'H'].forEach((name) => bindPatternGeometry(`#pattern${name}`, name.toLowerCase()));
  ['X', 'Y', 'W', 'H'].forEach((name) => bindImageGeometry(`#image${name}`, name.toLowerCase()));

  $$('[data-align]').forEach((button) =>
    button.addEventListener('click', () => {
      const items = selection().filter((item) => item.kind === 'effect' && !item.locked);
      if (!items.length) return;
      pushHistory();
      const minX = Math.min(...items.map((item) => item.x));
      const minY = Math.min(...items.map((item) => item.y));
      const maxX = Math.max(...items.map((item) => item.x + item.w));
      const maxY = Math.max(...items.map((item) => item.y + item.h));
      const mode = button.dataset.align;

      if (items.length > 1) {
        const centerX = (minX + maxX) / 2;
        const centerY = (minY + maxY) / 2;
        items.forEach((item) => {
          if (mode === 'left') item.x = minX;
          if (mode === 'right') item.x = maxX - item.w;
          if (mode === 'centerX') item.x = centerX - item.w / 2;
          if (mode === 'top') item.y = minY;
          if (mode === 'bottom') item.y = maxY - item.h;
          if (mode === 'centerY') item.y = centerY - item.h / 2;
        });
      } else {
        const item = items[0];
        let x = item.x;
        let y = item.y;
        if (mode === 'left') x = 0;
        if (mode === 'right') x = source.width - item.w;
        if (mode === 'centerX') x = (source.width - item.w) / 2;
        if (mode === 'top') y = 0;
        if (mode === 'bottom') y = source.height - item.h;
        if (mode === 'centerY') y = (source.height - item.h) / 2;
        item.x = x;
        item.y = y;
      }

      syncInspector();
      requestRender();
    }),
  );

  ['fg', 'bg'].forEach((key) => {
    $(`#${key}Color`).addEventListener('pointerdown', () => {
      if (selected()) pushHistory();
    });
    $(`#${key}Color`).addEventListener('input', (e) => {
      const r = selected();
      if (!r) return;
      r[key] = e.target.value;
      requestRender();
    });
  });

  $('#charsetInput').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.charset = e.target.value || ' .:-=+*#%@';
    requestRender();
  });

  $('#randomSeed').addEventListener('click', () => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.seed = Math.floor(Math.random() * 100000);
    requestRender();
  });

  const ensureDuotoneForToneColor = (r) => {
    if (r.kind === 'image' && r.preset !== 'duotone' && r.preset !== 'threshold') {
      r.preset = 'duotone';
      const select = $('#imagePreset');
      if (select) select.value = 'duotone';
      renderLayers({ selectRegion, syncInspector });
      showToast('已切换为「双色调」以显示暗部 / 亮部配色');
    }
  };

  bindLayerColor('#textColor', 'color');
  bindLayerColor('#textBgColor', 'bg');
  bindLayerColor('#darkColor', 'darkColor', ensureDuotoneForToneColor);
  bindLayerColor('#lightColor', 'lightColor', ensureDuotoneForToneColor);

  $('#textContent').addEventListener('focus', () => {
    if (selected()) pushHistory();
  });
  $('#textContent').addEventListener('input', (e) => {
    const r = selected();
    if (!r || r.kind !== 'text') return;
    r.text = e.target.value;
    fitTextDimensions(r);
    requestRender();
    renderLayers({ selectRegion, syncInspector });
  });

  $('#fontFamily').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.fontFamily = e.target.value;
    fitTextDimensions(r);
    syncInspector();
    requestRender();
  });

  $('#horizontalText').addEventListener('click', () => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.vertical = false;
    fitTextDimensions(r);
    syncInspector();
    requestRender();
  });

  $('#verticalText').addEventListener('click', () => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.vertical = true;
    fitTextDimensions(r);
    syncInspector();
    requestRender();
  });

  $('#textShowBg').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.showBg = e.target.checked;
    requestRender();
  });

  $('#imagePreset').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.preset = e.target.value;
    syncInspector();
    requestRender();
  });

  $('#removeWhite').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.removeWhite = e.target.checked;
    requestRender();
  });

  $('#invertImage').addEventListener('change', (e) => {
    const r = selected();
    if (!r) return;
    pushHistory();
    r.invert = e.target.checked;
    requestRender();
  });

  $('#centerAsset').addEventListener('click', () => {
    const r = selected();
    const a = r && state.assets.get(r.assetId);
    if (!a || r.locked) return;
    pushHistory();
    const scale = Math.min(canvas.width / a.width, canvas.height / a.height);
    r.w = a.width * scale;
    r.h = a.height * scale;
    r.x = (canvas.width - r.w) / 2;
    r.y = (canvas.height - r.h) / 2;
    r.rotation = 0;
    syncInspector();
    requestRender();
  });

  $('#moveUpBtn').addEventListener('click', () => moveLayer(1));
  $('#moveDownBtn').addEventListener('click', () => moveLayer(-1));
  $('#canvasSettingsBtn').addEventListener('click', () => {
    state.inspectorMode = state.inspectorMode === 'canvas' ? 'layer' : 'canvas';
    syncInspector();
    requestRender();
  });

  $$('.preset-btn').forEach((btn) => btn.addEventListener('click', () => applyCanvasPreset(btn)));

  const syncPixelsFromRatio = () => {
    const rw = Number($('#customRatioW').value);
    const rh = Number($('#customRatioH').value);
    if (!rw || !rh || rw <= 0 || rh <= 0) return;
    const baseShort = 1080;
    let w;
    let h;
    if (rw >= rh) {
      h = baseShort;
      w = Math.round((baseShort * rw) / rh);
    } else {
      w = baseShort;
      h = Math.round((baseShort * rh) / rw);
    }
    const maxEdge = 2400;
    if (Math.max(w, h) > maxEdge) {
      const s = maxEdge / Math.max(w, h);
      w = Math.round(w * s);
      h = Math.round(h * s);
    }
    $('#customCanvasW').value = w;
    $('#customCanvasH').value = h;
    $('#customRatioSummary').textContent = `${rw}:${rh} · ${w}×${h}`;
  };

  const applyCustomCanvas = () => {
    const w = Number($('#customCanvasW').value);
    const h = Number($('#customCanvasH').value);
    if (!w || !h || w < 120 || h < 120) {
      showToast('请输入有效的画布尺寸（最小 120px）');
      return;
    }
    applyCanvasSize(w, h, 'custom');
  };

  $('#customRatioW').addEventListener('input', syncPixelsFromRatio);
  $('#customRatioH').addEventListener('input', syncPixelsFromRatio);
  $('#applyCustomCanvasBtn').addEventListener('click', applyCustomCanvas);
  ['#customRatioW', '#customRatioH', '#customCanvasW', '#customCanvasH'].forEach((selector) => {
    $(selector).addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyCustomCanvas();
    });
  });
  bindCanvasRange('#paperNoiseRange', 'noise', '#paperNoiseValue', (v) => `${v}%`);
  bindBackgroundColor('#paperColor', 'bg');
  bindBackgroundColor('#paperColor2', 'bg2');

  $('#quickFullGridBtn').addEventListener('click', () => addPatternLayer('grid', true));
  $('#quickFullToneBtn').addEventListener('click', () => addPatternLayer('screentone', true));

  const setBackgroundMode = (gradient) => {
    pushHistory();
    state.canvasSettings.gradient = gradient;
    redrawBase();
    syncInspector();
    requestRender();
  };

  $('#solidBackground').addEventListener('click', () => setBackgroundMode(false));
  $('#gradientBackground').addEventListener('click', () => setBackgroundMode(true));

  $('#gradientAngleRange').addEventListener('pointerdown', pushHistory);
  $('#gradientAngleRange').addEventListener('input', (e) => {
    state.canvasSettings.gradientAngle = Number(e.target.value);
    $('#gradientAngleValue').textContent = `${state.canvasSettings.gradientAngle}°`;
    updateRangeFill(e.target);
    redrawBase();
    updateBackgroundPreview();
    requestRender();
  });

  $('#resetRegionBtn').addEventListener('click', () => {
    const r = selected();
    if (!r) return;
    pushHistory();
    if (r.kind === 'text') {
      const fresh = defaultText(canvas.width, canvas.height, r.id);
      Object.assign(r, fresh, { x: r.x, y: r.y });
      fitTextDimensions(r);
    } else if (r.kind === 'image') {
      const a = state.assets.get(r.assetId);
      if (a) Object.assign(r, defaultImage(canvas.width, canvas.height, r.assetId, r.name, a.width, a.height, r.id));
    } else if (r.kind === 'pattern') {
      const fresh = defaultPattern(canvas.width, canvas.height, r.patternType, r.fullCanvas, r.id);
      Object.assign(r, fresh, { x: r.x, y: r.y, w: r.w, h: r.h });
    } else {
      Object.assign(r, defaultRegion(r.x, r.y, r.w, r.h, r.id));
    }
    syncInspector();
    requestRender();
    showToast('当前图层参数已重置');
  });

  $('#selectTool').addEventListener('click', () => setTool('select'));
  $('#marqueeTool').addEventListener('click', () => setTool('marquee'));
  $('#patternBtn').addEventListener('click', () => addPatternLayer('grid', false));
  $('#deleteBtn').addEventListener('click', deleteRegion);
  $('#duplicateBtn').addEventListener('click', duplicateRegion);
  $('#undoBtn').addEventListener('click', () => undo(syncInspector));
  $('#zoomFit').addEventListener('click', fitCanvas);
  $('#zoomIn').addEventListener('click', () => setZoom(($('#canvasWrap').getBoundingClientRect().width / source.width) * 1.2));
  $('#zoomOut').addEventListener('click', () => setZoom(($('#canvasWrap').getBoundingClientRect().width / source.width) / 1.2));
  $('#previewBtn').addEventListener('click', () => setPreviewMode(!state.previewMode));

  const compareStart = (e) => {
    e.preventDefault();
    state.comparing = true;
    requestRender();
  };
  const compareEnd = () => {
    if (!state.comparing) return;
    state.comparing = false;
    requestRender();
  };
  $('#compareBtn').addEventListener('pointerdown', compareStart);
  window.addEventListener('pointerup', compareEnd);

  $('#textBtn').addEventListener('click', addTextLayer);
  $('#assetBtn').addEventListener('click', () => $('#assetInput').click());
  $('#assetInput').addEventListener('change', (e) => {
    addAssetFiles(e.target.files);
    e.target.value = '';
  });

  $('#exportBtn').addEventListener('click', exportPng);
}
