import { BAYER4, BAYER8, adjustedLum, clamp, luminance } from '../../utils/math.js';
import { cropCtx } from '../canvas.js';

export function drawPattern(c, r, w, h) {
  if (!r.transparentBg) {
    c.fillStyle = r.bg;
    c.fillRect(0, 0, w, h);
  }

  const image = cropCtx.getImageData(0, 0, w, h).data;
  const cell = r.effect === 'ascii' ? Math.max(5, r.size * 1.25) : r.size;
  const stepX = r.effect === 'ascii' ? cell * 0.72 : cell;
  const stepY = r.effect === 'ascii' ? cell * 1.05 : cell;
  const cut = (r.threshold / 100) * 0.72;
  const cols = Math.ceil(w / stepX);
  const rows = Math.ceil(h / stepY);

  let diffusion = null;
  let diffusionMask = null;

  if (r.effect === 'dither' && (r.algorithm === 'floyd' || r.algorithm === 'atkinson')) {
    diffusion = new Float32Array(cols * rows);
    diffusionMask = new Uint8Array(cols * rows);

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const px = Math.min(w - 1, Math.floor(gx * stepX + stepX / 2));
        const py = Math.min(h - 1, Math.floor(gy * stepY + stepY / 2));
        const i = (py * w + px) * 4;
        const l = adjustedLum(luminance(image[i], image[i + 1], image[i + 2]), r.contrast);
        diffusion[gy * cols + gx] = l < cut ? 0 : l * 255;
      }
    }

    const distribute = (x, y, error, factor) => {
      if (x >= 0 && x < cols && y >= 0 && y < rows) {
        diffusion[y * cols + x] += error * factor;
      }
    };

    for (let gy = 0; gy < rows; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        const index = gy * cols + gx;
        const old = diffusion[index];
        const ink = old >= 128 ? 1 : 0;
        diffusionMask[index] = ink;
        const error = old - ink * 255;
        const atkinson = r.algorithm === 'atkinson';
        const f = atkinson ? 1 / 8 : 1;

        distribute(gx + 1, gy, error, (atkinson ? 1 : 7 / 16) * f);
        distribute(gx - 1, gy + 1, error, (atkinson ? 1 : 3 / 16) * f);
        distribute(gx, gy + 1, error, (atkinson ? 1 : 5 / 16) * f);
        distribute(gx + 1, gy + 1, error, (atkinson ? 1 : 1 / 16) * f);
        if (atkinson) {
          distribute(gx + 2, gy, error, 1 / 8);
          distribute(gx, gy + 2, error, 1 / 8);
        }
      }
    }
  }

  const monoFont = r.effect === 'ascii'
    ? `${cell * 1.2}px ${getComputedStyle(document.documentElement).getPropertyValue('--mono')}`
    : null;
  if (monoFont) {
    c.font = monoFont;
  }

  c.textAlign = 'center';
  c.textBaseline = 'middle';

  const chars = r.charset || ' .:-=+*#%@';
  const matrix = r.algorithm === 'bayer8' ? BAYER8 : BAYER4;
  const matrixN = r.algorithm === 'bayer8' ? 8 : 4;
  const matrixArea = matrixN * matrixN;

  for (let y = 0, gy = 0; y < h; y += stepY, gy++) {
    for (let x = 0, gx = 0; x < w; x += stepX, gx++) {
      const px = Math.min(w - 1, Math.floor(x + stepX / 2));
      const py = Math.min(h - 1, Math.floor(y + stepY / 2));
      const i = (py * w + px) * 4;
      const red = image[i];
      const green = image[i + 1];
      const blue = image[i + 2];
      const gridIndex = gy * cols + gx;

      const l = diffusion
        ? clamp(diffusion[gridIndex] / 255, 0, 1)
        : adjustedLum(luminance(red, green, blue), r.contrast);

      if (l < cut || (diffusionMask && !diffusionMask[gridIndex])) continue;

      c.fillStyle = r.colorMode === 'source' ? `rgb(${red},${green},${blue})` : r.fg;

      if (r.effect === 'ascii') {
        const char = chars[Math.min(chars.length - 1, Math.floor(l * chars.length))];
        if (char !== ' ') {
          c.fillText(char, x + stepX / 2, y + stepY / 2);
        }
        continue;
      }

      if (r.effect === 'dither' && !diffusion) {
        const threshold = cut + ((matrix[(gy % matrixN) * matrixN + (gx % matrixN)] + 0.5) / matrixArea) * (1 - cut);
        if (l < threshold) continue;
      }

      const cx = x + stepX / 2;
      const cy = y + stepY / 2;
      const amount = r.effect === 'halftone' ? Math.sqrt(l) : 0.45 + l * 0.55;
      const size = cell * amount;

      if (r.effect === 'halftone' || r.shape === 'circle') {
        c.beginPath();
        c.arc(cx, cy, Math.max(0.4, size * 0.47), 0, Math.PI * 2);
        c.fill();
      } else if (r.shape === 'cross') {
        const thick = Math.max(1, cell * 0.16);
        c.fillRect(cx - size / 2, cy - thick / 2, size, thick);
        c.fillRect(cx - thick / 2, cy - size / 2, thick, size);
      } else if (r.shape === 'dash') {
        const thick = Math.max(1, cell * 0.13);
        c.fillRect(cx - size / 2, cy - thick / 2, size, thick);
      } else {
        c.fillRect(cx - size / 2, cy - size / 2, size, size);
      }
    }
  }
}
