import { $ } from '../utils/dom.js';
import { clamp, seededRandom } from '../utils/math.js';
import { state } from '../state/store.js';

export const canvas = $('#mainCanvas');
export const ctx = canvas.getContext('2d');

export const source = document.createElement('canvas');
export const sourceCtx = source.getContext('2d', { willReadFrequently: true });

export const originalSource = document.createElement('canvas');
export const originalSourceCtx = originalSource.getContext('2d', { willReadFrequently: true });

export const effectCanvas = document.createElement('canvas');
export const cropCanvas = document.createElement('canvas');
export const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });

export const auxCanvas = document.createElement('canvas');
export const auxCtx = auxCanvas.getContext('2d', { willReadFrequently: true });

let afterLayoutHook = () => {};
export function setAfterLayoutHook(fn) {
  afterLayoutHook = fn;
}

export function makeGradient(context, w, h) {
  const { canvasSettings } = state;
  const angle = ((canvasSettings.gradientAngle - 90) * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const length = Math.abs(w * cos) + Math.abs(h * sin);
  const cx = w / 2;
  const cy = h / 2;
  const gradient = context.createLinearGradient(
    cx - (cos * length) / 2,
    cy - (sin * length) / 2,
    cx + (cos * length) / 2,
    cy + (sin * length) / 2,
  );
  gradient.addColorStop(0, canvasSettings.bg);
  gradient.addColorStop(1, canvasSettings.bg2);
  return gradient;
}

export function redrawBase() {
  const { canvasSettings } = state;
  sourceCtx.fillStyle = canvasSettings.gradient
    ? makeGradient(sourceCtx, source.width, source.height)
    : canvasSettings.bg;
  sourceCtx.fillRect(0, 0, source.width, source.height);

  if (canvasSettings.noise > 0) {
    const image = sourceCtx.getImageData(0, 0, source.width, source.height);
    const rnd = seededRandom(90210);
    const amount = canvasSettings.noise / 100;
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (rnd() - 0.5) * 110 * amount;
      image.data[i] += n;
      image.data[i + 1] += n;
      image.data[i + 2] += n;
    }
    sourceCtx.putImageData(image, 0, 0);
  }
}

export function resizeBase(w, h) {
  source.width = canvas.width = Math.round(w);
  source.height = canvas.height = Math.round(h);
  redrawBase();
  fitCanvas();
}

export function updateBackgroundPreview() {
  const { canvasSettings } = state;
  const bgStyle = canvasSettings.gradient
    ? `linear-gradient(${canvasSettings.gradientAngle}deg, ${canvasSettings.bg}, ${canvasSettings.bg2})`
    : canvasSettings.bg;

  const swatch = $('#bgHeaderSwatch');
  if (swatch) swatch.style.background = bgStyle;

  const summary = $('#backgroundSummary');
  if (summary) {
    summary.textContent = canvasSettings.gradient
      ? `渐变 ${canvasSettings.gradientAngle}°`
      : canvasSettings.bg.toUpperCase();
  }
}

export function fitCanvas() {
  state.zoom = 1;
  const vw = Math.max(120, $('#viewport').clientWidth - 70);
  const vh = Math.max(120, $('#viewport').clientHeight - 70);
  const scale = Math.max(0.03, Math.min(vw / source.width, vh / source.height, 1.5));
  $('#canvasWrap').style.width = `${source.width * scale}px`;
  $('#canvasWrap').style.height = `${source.height * scale}px`;
  $('#zoomValue').textContent = 'FIT';
  afterLayoutHook();
}

export function setZoom(next) {
  const scale = clamp(next, 0.1, 4);
  state.zoom = scale;
  $('#canvasWrap').style.width = `${source.width * scale}px`;
  $('#canvasWrap').style.height = `${source.height * scale}px`;
  $('#zoomValue').textContent = `${Math.round(scale * 100)}%`;
  afterLayoutHook();
}

export function canvasPoint(e, constrain = true) {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * source.width;
  const y = ((e.clientY - rect.top) / rect.height) * source.height;
  return constrain
    ? { x: clamp(x, 0, source.width), y: clamp(y, 0, source.height) }
    : { x, y };
}
