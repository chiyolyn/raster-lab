import defaultSampleUrl from './assets/default-sample.png';
import { $, showToast } from './utils/dom.js';
import {
  defaultImage,
  defaultPattern,
  defaultRegion,
  setSingleSelection,
  state,
} from './state/store.js';
import { selectRegion } from './state/actions.js';
import { initFontBindings, restoreImportedFonts } from './services/fonts.js';
import {
  canvas,
  fitCanvas,
  originalSource,
  originalSourceCtx,
  redrawBase,
  setAfterLayoutHook,
  source,
  updateBackgroundPreview,
} from './engine/canvas.js';
import { requestRender, setAfterRenderHook } from './engine/renderer.js';
import { setRegionPointerDownHandler, updateRegionBoxes } from './ui/overlays.js';
import { setSelectRegionRef, syncInspector } from './ui/inspector.js';
import { initUIBindings } from './ui/bindings.js';
import { initCanvasPointerEvents, startRegionGesture } from './interaction/gestures.js';
import { initGlobalInteractions } from './interaction/shortcuts.js';

function finishImageSetup() {
  $('#canvasName').textContent = state.imageName.toUpperCase();
  updateBackgroundPreview();
  fitCanvas();
  syncInspector();
  requestRender();
}

function makeSample() {
  const img = new Image();
  img.onload = () => {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    source.width = canvas.width = w;
    source.height = canvas.height = h;
    originalSource.width = w;
    originalSource.height = h;
    originalSourceCtx.drawImage(img, 0, 0);

    state.assets.clear();
    state.assetCache.clear();
    state.assetSequence = 1;
    state.assets.set(1, originalSource);
    redrawBase();

    const sampleImage = defaultImage(w, h, 1, 'SAMPLE_LINEART.PNG', w, h, 1);
    Object.assign(sampleImage, { x: 0, y: 0, w, h, removeWhite: false });

    const samplePattern = defaultPattern(w, h, 'screentone', false, 2);
    Object.assign(samplePattern, {
      x: Math.round(w * 0.06),
      y: Math.round(h * 0.08),
      w: Math.round(w * 0.44),
      h: Math.round(h * 0.46),
      opacity: 38,
      size: 12,
      density: 62,
      blend: 'multiply',
    });

    const sampleEffect = defaultRegion(
      Math.round(w * 0.44),
      Math.round(h * 0.56),
      Math.round(w * 0.46),
      Math.round(h * 0.28),
      3,
    );
    sampleEffect.size = 7;
    sampleEffect.threshold = 42;
    sampleEffect.decorVisible = false;

    state.regions = [sampleImage, samplePattern, sampleEffect];
    setSingleSelection(2);
    state.history = [];
    finishImageSetup();
  };
  img.onerror = () => showToast('默认图片载入失败');
  img.src = defaultSampleUrl;
}

function bootstrap() {
  setAfterLayoutHook(updateRegionBoxes);
  setAfterRenderHook(updateRegionBoxes);
  setRegionPointerDownHandler(startRegionGesture);
  setSelectRegionRef(selectRegion);

  initFontBindings(syncInspector);
  initUIBindings();
  initCanvasPointerEvents();
  initGlobalInteractions();

  new ResizeObserver(() => {
    if (source.width) fitCanvas();
  }).observe($('#viewport'));

  makeSample();
  restoreImportedFonts();
}

bootstrap();
