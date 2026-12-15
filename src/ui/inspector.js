import { $, $$ } from '../utils/dom.js';
import { layerName, layerPrefix, selected, state } from '../state/store.js';
import { canvas, updateBackgroundPreview } from '../engine/canvas.js';
import { renderLayers } from './layers.js';

export function updateRangeFill(input) {
  input.style.setProperty('--fill', `${((input.value - input.min) / (input.max - input.min)) * 100}%`);
}

export function bindValue(inputSelector, value, outputSelector, display) {
  const input = $(inputSelector);
  input.value = value;
  $(outputSelector).textContent = display;
  updateRangeFill(input);
}

let selectRegionRef = () => {};
export function setSelectRegionRef(fn) {
  selectRegionRef = fn;
}

export function syncInspector() {
  const r = selected();
  const kind = r?.kind || 'effect';
  const layerMode = state.inspectorMode === 'layer';

  $('#effectInspector').classList.toggle('hidden', !layerMode || !r || kind !== 'effect');
  $('#patternInspector').classList.toggle('hidden', !layerMode || !r || kind !== 'pattern');
  $('#textInspector').classList.toggle('hidden', !layerMode || !r || kind !== 'text');
  $('#imageInspector').classList.toggle('hidden', !layerMode || !r || kind !== 'image');
  $('#canvasInspector').classList.toggle('hidden', layerMode);
  const i18n = window.__rasterI18n;
  $('#canvasSettingsBtn').classList.toggle('active', !layerMode);
  $('#canvasSettingsBtn').textContent = layerMode
    ? (i18n ? i18n.t('canvasSettings') : '画布设置')
    : (i18n ? i18n.t('backToLayer') : '返回图层');

  $$('.effect-btn[data-effect]').forEach((b) => b.classList.toggle('active', b.dataset.effect === r?.effect));
  const prefix = r ? layerPrefix(r) : 'DX';
  const regionIdEl = $('#regionId');
  if (regionIdEl) {
    regionIdEl.textContent = layerMode && r
      ? state.selectedIds.size > 1
        ? `${state.selectedIds.size} SELECTED`
        : `${prefix}${String(r.id).padStart(2, '0')}`
      : layerMode
        ? 'NO LAYER'
        : `${canvas.width}×${canvas.height}`;
  }
  const inspectorTitle = $('#inspectorTitle');
  if (inspectorTitle) {
    if (!layerMode) {
      inspectorTitle.textContent = `${i18n ? i18n.t('canvasSettings') : '画布设置'} · ${canvas.width}×${canvas.height}`;
    } else if (!r) {
      inspectorTitle.textContent = i18n ? i18n.t('noLayer') : '未选中图层';
    } else if (state.selectedIds.size > 1) {
      inspectorTitle.textContent = i18n ? i18n.t('multiSelected', state.selectedIds.size) : `已选 ${state.selectedIds.size} 个图层`;
    } else {
      inspectorTitle.textContent = i18n ? i18n.layerName(r) : layerName(r);
    }
  }

  if (r && kind === 'effect') {
    $$('[data-mask]').forEach((b) => b.classList.toggle('active', b.dataset.mask === (r.mask || 'rect')));
    bindValue('#effectRotationRange', r.rotation || 0, '#effectRotationValue', `${r.rotation || 0}°`);
    $('#selectionCount').textContent = `${String(state.selectedIds.size).padStart(2, '0')} SELECTED`;
    $('#regionX').value = Math.round(r.x);
    $('#regionY').value = Math.round(r.y);
    $('#regionW').value = Math.round(r.w);
    $('#regionH').value = Math.round(r.h);
    $('#regionX').disabled = $('#regionY').disabled = state.selectedIds.size > 1 || !!r.locked;
    $('#regionW').disabled = $('#regionH').disabled = $('#effectRotationRange').disabled = !!r.locked;

    $('#geometryHint').textContent = state.selectedIds.size > 1
      ? `已选 ${state.selectedIds.size} 个效果框：W / H 会应用到全部所选框；对齐按钮按所选对象相互对齐。`
      : 'Shift 点击可多选；Shift 拖动四角等比缩放。单选对齐按钮以画布为基准。';
    $('#alignLabel').textContent = state.selectedIds.size > 1 ? '多选相互对齐' : '单选对齐画布';

    $('#decorEnabled').checked = !!r.decorVisible;
    $('#decorControls').classList.toggle('hidden', !r.decorVisible);
    $('#decorColor').value = r.decorColor;
    $('#decorDash').checked = r.decorDash;
    $('#decorHandles').checked = r.decorHandles;
    $('#decorLabel').checked = r.decorLabel;
    $('#decorLabelText').value = r.decorLabelText;
    bindValue('#decorWidthRange', r.decorWidth, '#decorWidthValue', `${r.decorWidth} px`);
    bindValue('#decorHandleSizeRange', r.decorHandleSize, '#decorHandleSizeValue', `${r.decorHandleSize} px`);

    bindValue('#sizeRange', r.size, '#sizeValue', `${r.size} px`);
    bindValue('#thresholdRange', r.threshold, '#thresholdValue', r.threshold);
    bindValue('#contrastRange', r.contrast, '#contrastValue', `${r.contrast}%`);
    bindValue('#shiftRange', r.shift, '#shiftValue', `${r.shift} px`);
    bindValue('#opacityRange', r.opacity, '#opacityValue', `${r.opacity}%`);

    $('#charsetInput').value = r.charset;
    $('#fgColor').value = r.fg;
    $('#bgColor').value = r.bg;
    $('#algorithmSelect').value = r.algorithm || 'bayer4';
    $('#transparentBg').checked = !!r.transparentBg;

    $('#algorithmControl').classList.toggle('hidden', r.effect !== 'dither');
    const sizeLabels = { glitch: '切片高度', ascii: '字符间距', bloom: '弥散半径', glass: '模糊强度', noise: '颗粒尺寸' };
    const thresholdLabels = { glitch: '故障强度', bloom: '发光阈值', glass: '折射强度', noise: '噪点强度' };
    $('#sizeLabel').textContent = sizeLabels[r.effect] || '网格尺寸';
    $('#thresholdControl').classList.toggle('hidden', false);
    $('#thresholdControl label').textContent = thresholdLabels[r.effect] || '亮度阈值';
    $('#contrastControl').classList.toggle('hidden', r.effect === 'glitch');
    $('#shiftControl').classList.toggle('hidden', r.effect !== 'glitch');
    $('#seedControl').classList.toggle('hidden', !['glitch', 'glass', 'noise'].includes(r.effect));
    $('#seedControl span').textContent = r.effect === 'glitch' ? '故障随机序列' : '随机序列';
    $('#shapeControl').classList.toggle('hidden', r.effect !== 'dither');
    $('#charsetControl').classList.toggle('hidden', r.effect !== 'ascii');
    $('#colorSection').classList.toggle('hidden', ['glitch', 'bloom', 'glass', 'noise'].includes(r.effect));

    $$('.shape-btn[data-shape]').forEach((b) => b.classList.toggle('active', b.dataset.shape === r.shape));
    $$('.segment[data-color-mode]').forEach((b) => b.classList.toggle('active', b.dataset.colorMode === r.colorMode));
  }

  if (r && kind === 'pattern') {
    $$('[data-pattern]').forEach((b) => b.classList.toggle('active', b.dataset.pattern === r.patternType));
    $('#patternLocalBtn').classList.toggle('active', !r.fullCanvas);
    $('#patternFullBtn').classList.toggle('active', !!r.fullCanvas);
    $('#patternFullNote').classList.toggle('hidden', !r.fullCanvas);
    $('#patternGeometryControls').classList.toggle('hidden', !!r.fullCanvas);

    $('#patternX').value = Math.round(r.x);
    $('#patternY').value = Math.round(r.y);
    $('#patternW').value = Math.round(r.w);
    $('#patternH').value = Math.round(r.h);
    ['#patternX', '#patternY', '#patternW', '#patternH', '#patternRotationRange'].forEach((id) => {
      $(id).disabled = !!r.locked || !!r.fullCanvas;
    });
    $$('[data-pattern-mask]').forEach((b) => b.classList.toggle('active', b.dataset.patternMask === (r.mask || 'rect')));
    bindValue('#patternRotationRange', r.rotation || 0, '#patternRotationValue', `${r.rotation || 0}°`);

    const isGrid = r.patternType === 'grid';
    const isTone = r.patternType === 'screentone';
    const isPolka = r.patternType === 'polka';
    const isChecker = r.patternType === 'checker';
    const toneMode = r.toneMode || 'linear';

    $('#gridStyleControl').classList.toggle('hidden', !isGrid);
    $$('[data-grid-style]').forEach((b) => b.classList.toggle('active', b.dataset.gridStyle === (r.gridStyle || 'lines')));

    $('#toneModeControl').classList.toggle('hidden', !isTone);
    $$('[data-tone-mode]').forEach((b) => b.classList.toggle('active', b.dataset.toneMode === toneMode));
    $('#toneAngleControl').classList.toggle('hidden', !isTone);
    $('#toneGradAngleControl').classList.toggle('hidden', !isTone || toneMode !== 'linear');
    $('#toneGradRangeControl').classList.toggle('hidden', !isTone || toneMode === 'uniform');
    bindValue('#toneAngleRange', r.toneAngle ?? 45, '#toneAngleValue', `${r.toneAngle ?? 45}°`);
    bindValue('#toneGradAngleRange', r.toneGradAngle ?? 180, '#toneGradAngleValue', `${r.toneGradAngle ?? 180}°`);
    bindValue('#toneGradStartRange', r.toneGradStart ?? 10, '#toneGradStartValue', `${r.toneGradStart ?? 10}%`);
    bindValue('#toneGradEndRange', r.toneGradEnd ?? 92, '#toneGradEndValue', `${r.toneGradEnd ?? 92}%`);

    $('#polkaStaggerControl').classList.toggle('hidden', !isPolka);
    $('#polkaStagger').checked = r.polkaStagger !== false;

    const sizeLabels = {
      grid: '网格间距',
      screentone: '网点间距',
      polka: '波点间距',
      diagonal: '斜纹间距',
      scan: '行间距',
      checker: '方格尺寸',
    };
    const densityLabels = {
      grid: '线条粗细',
      screentone: '网点浓度',
      polka: '圆点大小',
      diagonal: '线条粗细',
      scan: '线条粗细',
    };
    $('#patternSizeLabel').textContent = sizeLabels[r.patternType] || '平铺间距';
    $('#patternDensityControl').classList.toggle('hidden', isChecker);
    $('#patternDensityLabel').textContent = densityLabels[r.patternType] || '粗细 / 密度';

    bindValue('#patternSizeRange', r.size, '#patternSizeValue', `${r.size} px`);
    bindValue('#patternDensityRange', r.density ?? 45, '#patternDensityValue', `${r.density ?? 45}%`);
    bindValue('#patternOpacityRange', r.opacity, '#patternOpacityValue', `${r.opacity}%`);
    $('#patternBlend').value = r.blend || 'multiply';
    $('#patternColor').value = r.color;
    $('#patternBg').value = r.bg;
    $('#patternTransparentBg').checked = r.transparentBg !== false;

    $('#patternDecorEnabled').checked = !!r.decorVisible;
    $('#patternDecorControls').classList.toggle('hidden', !r.decorVisible);
    $('#patternDecorColor').value = r.decorColor;
    $('#patternDecorDash').checked = !!r.decorDash;
    $('#patternDecorHandles').checked = r.decorHandles !== false;
    $('#patternDecorLabel').checked = r.decorLabel !== false;
    $('#patternDecorLabelText').value = r.decorLabelText || '';
    bindValue('#patternDecorWidthRange', r.decorWidth, '#patternDecorWidthValue', `${r.decorWidth} px`);
    bindValue('#patternDecorHandleSizeRange', r.decorHandleSize, '#patternDecorHandleSizeValue', `${r.decorHandleSize} px`);
  }

  if (r && kind === 'text') {
    ['#fontSizeRange', '#lineHeightRange', '#letterSpacingRange', '#rotationRange'].forEach((id) => {
      $(id).disabled = !!r.locked;
    });
    $('#textContent').value = r.text;
    $('#fontFamily').value = r.fontFamily;
    $('#textColor').value = r.color;
    $('#textBgColor').value = r.bg;
    $('#textShowBg').checked = r.showBg;
    bindValue('#fontSizeRange', r.fontSize, '#fontSizeValue', `${Math.round(r.fontSize)} px`);
    bindValue('#lineHeightRange', r.lineHeight * 100, '#lineHeightValue', r.lineHeight.toFixed(2));
    bindValue('#letterSpacingRange', r.letterSpacing, '#letterSpacingValue', `${r.letterSpacing} px`);
    bindValue('#rotationRange', r.rotation, '#rotationValue', `${r.rotation}°`);
    bindValue('#textOpacityRange', r.opacity, '#textOpacityValue', `${r.opacity}%`);
    $('#horizontalText').classList.toggle('active', !r.vertical);
    $('#verticalText').classList.toggle('active', r.vertical);
  }

  if (r && kind === 'image') {
    $('#imageX').value = Math.round(r.x);
    $('#imageY').value = Math.round(r.y);
    $('#imageW').value = Math.round(r.w);
    $('#imageH').value = Math.round(r.h);
    ['#imageX', '#imageY', '#imageW', '#imageH', '#imageRotationRange'].forEach((id) => {
      $(id).disabled = !!r.locked;
    });
    $('#centerAsset').disabled = !!r.locked;
    $('#imagePreset').value = r.preset;
    $('#removeWhite').checked = r.removeWhite;
    $('#invertImage').checked = r.invert;
    $('#darkColor').value = r.darkColor;
    $('#lightColor').value = r.lightColor;
    bindValue('#brightnessRange', r.brightness, '#brightnessValue', r.brightness);
    bindValue('#imageContrastRange', r.contrast, '#imageContrastValue', `${r.contrast}%`);
    bindValue('#imageRotationRange', r.rotation, '#imageRotationValue', `${r.rotation}°`);
    bindValue('#imageOpacityRange', r.opacity, '#imageOpacityValue', `${r.opacity}%`);
  }

  const { canvasSettings } = state;
  $$('.preset-btn').forEach((b) => b.classList.toggle('active', b.dataset.preset === canvasSettings.preset));
  if (canvas.width && canvas.height) {
    const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
    const d = gcd(canvas.width, canvas.height);
    const rw = canvas.width / d;
    const rh = canvas.height / d;
    const ratioLabel = rw <= 32 && rh <= 32 ? `${rw}:${rh}` : `${(canvas.width / canvas.height).toFixed(2)}:1`;
    if (document.activeElement !== $('#customCanvasW')) $('#customCanvasW').value = canvas.width;
    if (document.activeElement !== $('#customCanvasH')) $('#customCanvasH').value = canvas.height;
    if (document.activeElement !== $('#customRatioW') && document.activeElement !== $('#customRatioH')) {
      $('#customRatioW').value = rw <= 99 && rh <= 99 ? rw : Math.round((canvas.width / Math.min(canvas.width, canvas.height)) * 10);
      $('#customRatioH').value = rw <= 99 && rh <= 99 ? rh : Math.round((canvas.height / Math.min(canvas.width, canvas.height)) * 10);
    }
    $('#customRatioSummary').textContent = `${ratioLabel} · ${canvas.width}×${canvas.height}`;
  }
  $('#paperColor').value = canvasSettings.bg;
  $('#paperColor2').value = canvasSettings.bg2;
  $('#solidBackground').classList.toggle('active', !canvasSettings.gradient);
  $('#gradientBackground').classList.toggle('active', canvasSettings.gradient);
  $('#gradientControls').classList.toggle('hidden', !canvasSettings.gradient);
  $('#secondColorField').classList.toggle('hidden', !canvasSettings.gradient);
  bindValue('#gradientAngleRange', canvasSettings.gradientAngle, '#gradientAngleValue', `${canvasSettings.gradientAngle}°`);
  updateBackgroundPreview();
  bindValue('#paperNoiseRange', canvasSettings.noise, '#paperNoiseValue', `${canvasSettings.noise}%`);

  renderLayers({ selectRegion: selectRegionRef, syncInspector });
  window.__rasterI18n?.refreshDynamic();
}
