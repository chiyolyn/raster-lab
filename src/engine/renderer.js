import { clamp, hexRgb, luminance } from '../utils/math.js';
import { showToast } from '../utils/dom.js';
import { FONT_STACKS } from '../state/constants.js';
import { layerPrefix, state } from '../state/store.js';
import { canvas, cropCanvas, cropCtx, ctx, effectCanvas, source } from './canvas.js';
import { renderEffect } from './effects/index.js';
import { drawTexture } from './effects/texture.js';

let afterRenderHook = () => {};
export function setAfterRenderHook(fn) {
  afterRenderHook = fn;
}

export function requestRender() {
  if (state.renderQueued) return;
  state.renderQueued = true;
  requestAnimationFrame(() => {
    state.renderQueued = false;
    render();
  });
}

export function render() {
  if (!source.width) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0);

  if (!state.comparing) {
    state.regions.forEach((region) => {
      if (!region.visible) return;
      if (region.kind === 'text') drawTextLayer(region);
      else if (region.kind === 'image') drawImageLayer(region);
      else if (region.kind === 'pattern') drawPatternLayer(region);
      else renderRegion(region);
    });
  }

  afterRenderHook();
}

export function measureTextBox(r) {
  const measure = effectCanvas.getContext('2d');
  measure.font = `${r.fontSize}px ${FONT_STACKS[r.fontFamily] || 'monospace'}`;
  const lines = (r.text || ' ').split('\n');

  if (r.vertical) {
    const height = Math.max(
      r.fontSize,
      ...lines.map((line) => Array.from(line).length * (r.fontSize + r.letterSpacing) - r.letterSpacing),
    );
    return {
      w: Math.max(r.fontSize, lines.length * r.fontSize * r.lineHeight),
      h: height,
    };
  }

  const width = Math.max(
    40,
    ...lines.map((line) =>
      Array.from(line).reduce(
        (sum, char, i, arr) => sum + measure.measureText(char).width + (i < arr.length - 1 ? r.letterSpacing : 0),
        0,
      ),
    ),
  );
  return {
    w: width,
    h: Math.max(r.fontSize, lines.length * r.fontSize * r.lineHeight),
  };
}

export function fitTextDimensions(r) {
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const box = measureTextBox(r);
  r.w = box.w;
  r.h = box.h;
  r.x = clamp(cx - r.w / 2, 0, Math.max(0, canvas.width - r.w));
  r.y = clamp(cy - r.h / 2, 0, Math.max(0, canvas.height - r.h));
}

export function drawTextLayer(r) {
  const box = measureTextBox(r);
  const w = Math.max(1, Math.round(r.w));
  const h = Math.max(1, Math.round(r.h));
  effectCanvas.width = w;
  effectCanvas.height = h;
  const c = effectCanvas.getContext('2d');
  c.clearRect(0, 0, w, h);
  c.scale(w / box.w, h / box.h);

  if (r.showBg) {
    c.fillStyle = r.bg;
    c.fillRect(0, 0, box.w, box.h);
  }

  c.font = `${r.fontSize}px ${FONT_STACKS[r.fontFamily] || 'monospace'}`;
  c.fillStyle = r.color;
  c.textBaseline = 'top';
  const lines = (r.text || '').split('\n');

  if (r.vertical) {
    lines.forEach((line, column) =>
      Array.from(line).forEach((char, row) =>
        c.fillText(char, column * r.fontSize * r.lineHeight, row * (r.fontSize + r.letterSpacing)),
      ),
    );
  } else {
    lines.forEach((line, row) => {
      let x = 0;
      Array.from(line).forEach((char) => {
        c.fillText(char, x, row * r.fontSize * r.lineHeight);
        x += c.measureText(char).width + r.letterSpacing;
      });
    });
  }

  ctx.save();
  ctx.globalAlpha = r.opacity / 100;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  ctx.rotate((r.rotation * Math.PI) / 180);
  ctx.drawImage(effectCanvas, -r.w / 2, -r.h / 2, r.w, r.h);
  ctx.restore();
}

export function processedAsset(r) {
  const original = state.assets.get(r.assetId);
  if (!original) return null;

  const key = `${r.assetId}:${r.preset}:${r.brightness}:${r.contrast}:${r.removeWhite}:${r.invert}:${r.darkColor}:${r.lightColor}`;
  if (state.assetCache.has(key)) return state.assetCache.get(key);

  const out = document.createElement('canvas');
  out.width = original.width;
  out.height = original.height;
  const c = out.getContext('2d', { willReadFrequently: true });
  c.drawImage(original, 0, 0);

  const image = c.getImageData(0, 0, out.width, out.height);
  const data = image.data;
  const dark = hexRgb(r.darkColor);
  const light = hexRgb(r.lightColor);
  const contrast = r.contrast / 100;

  for (let i = 0; i < data.length; i += 4) {
    let red = clamp((data[i] - 128) * contrast + 128 + r.brightness * 2.55, 0, 255);
    let green = clamp((data[i + 1] - 128) * contrast + 128 + r.brightness * 2.55, 0, 255);
    let blue = clamp((data[i + 2] - 128) * contrast + 128 + r.brightness * 2.55, 0, 255);

    if (r.invert) {
      red = 255 - red;
      green = 255 - green;
      blue = 255 - blue;
    }

    const l = luminance(red, green, blue);
    if (r.removeWhite && l > 0.88) data[i + 3] = 0;

    if (r.preset === 'grayscale' || r.preset === 'high-contrast') {
      let v = l * 255;
      if (r.preset === 'high-contrast') {
        v = v < 128
          ? 255 * 2 * (v / 255) ** 2
          : 255 * (1 - 2 * (1 - v / 255) ** 2);
      }
      data[i] = data[i + 1] = data[i + 2] = v;
    } else if (r.preset === 'threshold') {
      const rgb = l < 0.56 ? dark : light;
      data[i] = rgb[0];
      data[i + 1] = rgb[1];
      data[i + 2] = rgb[2];
    } else if (r.preset === 'duotone') {
      data[i] = dark[0] + (light[0] - dark[0]) * l;
      data[i + 1] = dark[1] + (light[1] - dark[1]) * l;
      data[i + 2] = dark[2] + (light[2] - dark[2]) * l;
    } else {
      data[i] = red;
      data[i + 1] = green;
      data[i + 2] = blue;
    }
  }

  c.putImageData(image, 0, 0);
  if (state.assetCache.size > 30) {
    state.assetCache.delete(state.assetCache.keys().next().value);
  }
  state.assetCache.set(key, out);
  return out;
}

export function drawImageLayer(r) {
  const image = processedAsset(r);
  if (!image) return;
  ctx.save();
  ctx.globalAlpha = r.opacity / 100;
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  ctx.rotate((r.rotation * Math.PI) / 180);
  ctx.drawImage(image, -r.w / 2, -r.h / 2, r.w, r.h);
  ctx.restore();
}

export function applyEffectMask(c, r, w, h) {
  if (!r.mask || r.mask === 'rect') return;
  c.save();
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = '#fff';
  c.beginPath();
  if (r.mask === 'circle') {
    c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  } else {
    c.moveTo(w / 2, 0);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.closePath();
  }
  c.fill();
  c.restore();
}

export function drawDecoration(r) {
  const c = ctx;
  const size = r.decorHandleSize;
  const half = size / 2;
  const points = [
    [0, 0], [0.5, 0], [1, 0],
    [0, 0.5], [1, 0.5],
    [0, 1], [0.5, 1], [1, 1],
  ];

  c.save();
  c.strokeStyle = r.decorColor;
  c.fillStyle = r.decorColor;
  c.lineWidth = r.decorWidth;
  c.setLineDash(r.decorDash ? [r.decorWidth * 4, r.decorWidth * 2] : []);
  c.strokeRect(
    r.x + r.decorWidth / 2,
    r.y + r.decorWidth / 2,
    Math.max(0, r.w - r.decorWidth),
    Math.max(0, r.h - r.decorWidth),
  );
  c.setLineDash([]);

  if (r.decorHandles) {
    points.forEach(([px, py]) => {
      const x = r.x + r.w * px - half;
      const y = r.y + r.h * py - half;
      c.fillRect(x, y, size, size);
      c.strokeStyle = '#171915';
      c.lineWidth = 1;
      c.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
    });
  }

  if (r.decorLabel) {
    const prefix = layerPrefix(r);
    const label = r.decorLabelText.trim() || `${prefix}${String(r.id).padStart(2, '0')}`;
    const fontSize = Math.max(13, size + 3);
    c.font = `${fontSize}px ${FONT_STACKS['monospace']}`;
    const width = c.measureText(label).width + 16;
    const height = fontSize + 10;
    const y = r.y >= height + 4 ? r.y - height : r.y;
    c.fillStyle = r.decorColor;
    c.fillRect(r.x, y, width, height);
    c.fillStyle = '#171915';
    c.textBaseline = 'middle';
    c.fillText(label, r.x + 8, y + height / 2);
  }

  c.restore();
}

export function drawPatternLayer(r) {
  const x = Math.round(r.x);
  const y = Math.round(r.y);
  const w = Math.max(1, Math.round(r.w));
  const h = Math.max(1, Math.round(r.h));

  effectCanvas.width = w;
  effectCanvas.height = h;
  const ec = effectCanvas.getContext('2d');
  ec.clearRect(0, 0, w, h);

  drawTexture(ec, r, w, h);
  applyEffectMask(ec, r, w, h);

  const cx = x + w / 2;
  const cy = y + h / 2;
  const angle = ((r.rotation || 0) * Math.PI) / 180;

  ctx.save();
  ctx.globalAlpha = r.opacity / 100;
  ctx.globalCompositeOperation = r.blend || 'source-over';
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.drawImage(effectCanvas, -w / 2, -h / 2, w, h);
  ctx.restore();

  if (r.decorVisible) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.translate(-cx, -cy);
    drawDecoration(r);
    ctx.restore();
  }
}

export function renderRegion(r) {
  const x = Math.round(clamp(r.x, 0, source.width - 1));
  const y = Math.round(clamp(r.y, 0, source.height - 1));
  const w = Math.max(1, Math.round(Math.min(r.w, source.width - x)));
  const h = Math.max(1, Math.round(Math.min(r.h, source.height - y)));

  cropCanvas.width = effectCanvas.width = w;
  cropCanvas.height = effectCanvas.height = h;
  cropCtx.drawImage(canvas, x, y, w, h, 0, 0, w, h);

  const ec = effectCanvas.getContext('2d', { willReadFrequently: true });
  ec.clearRect(0, 0, w, h);

  renderEffect(ec, r, w, h);
  applyEffectMask(ec, r, w, h);

  const cx = x + w / 2;
  const cy = y + h / 2;
  const angle = ((r.rotation || 0) * Math.PI) / 180;

  ctx.save();
  ctx.globalAlpha = r.opacity / 100;
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.drawImage(effectCanvas, -w / 2, -h / 2, w, h);
  ctx.restore();

  if (r.decorVisible) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.translate(-cx, -cy);
    drawDecoration(r);
    ctx.restore();
  }
}

export function exportPng() {
  state.comparing = false;
  render();
  canvas.toBlob((blob) => {
    if (!blob) return showToast('导出失败，请重试');
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `${state.imageName.replace(/\.[^.]+$/, '')}-raster.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`PNG 已导出 · ${canvas.width} × ${canvas.height}`);
  }, 'image/png');
}
