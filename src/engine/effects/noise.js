import { clamp, seededRandom } from '../../utils/math.js';
import { cropCanvas } from '../canvas.js';

export function drawNoise(c, r, w, h) {
  c.drawImage(cropCanvas, 0, 0);
  const image = c.getImageData(0, 0, w, h);
  const data = image.data;
  const rnd = seededRandom(r.seed);
  const grain = Math.max(1, Math.round(r.size / 2));
  const amount = r.threshold / 100;
  const contrast = r.contrast / 100;

  for (let y = 0; y < h; y += grain) {
    for (let x = 0; x < w; x += grain) {
      const n = (rnd() - 0.5) * 260 * amount;
      const maxPy = Math.min(h, y + grain);
      const maxPx = Math.min(w, x + grain);
      for (let py = y; py < maxPy; py++) {
        for (let px = x; px < maxPx; px++) {
          const i = (py * w + px) * 4;
          data[i] = clamp((data[i] - 128) * contrast + 128 + n, 0, 255);
          data[i + 1] = clamp((data[i + 1] - 128) * contrast + 128 + n, 0, 255);
          data[i + 2] = clamp((data[i + 2] - 128) * contrast + 128 + n, 0, 255);
        }
      }
    }
  }

  c.putImageData(image, 0, 0);
}
