import { clamp, seededRandom } from '../../utils/math.js';
import { cropCtx } from '../canvas.js';

export function drawGlitch(c, r, w, h) {
  const image = cropCtx.getImageData(0, 0, w, h);
  const src = image.data;
  const out = c.createImageData(w, h);
  const dst = out.data;
  const rnd = seededRandom(r.seed);
  const intensity = r.threshold / 100;

  let sliceShift = 0;
  let sliceNoise = 0;

  for (let y = 0; y < h; y++) {
    if (y % Math.max(2, r.size) === 0) {
      const active = rnd() < 0.18 + intensity * 0.62;
      sliceShift = active ? Math.round((rnd() - 0.5) * w * intensity * 0.45) : 0;
      sliceNoise = rnd();
    }
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const sx = clamp(x + sliceShift, 0, w - 1);
      const si = (y * w + sx) * 4;
      const ri = (y * w + clamp(x + r.shift, 0, w - 1)) * 4;
      const bi = (y * w + clamp(x - r.shift, 0, w - 1)) * 4;
      const noise = sliceNoise > 0.94 && rnd() > 0.7 ? (rnd() - 0.5) * 180 * intensity : 0;

      dst[i] = clamp(src[ri] + noise, 0, 255);
      dst[i + 1] = clamp(src[si + 1] - noise * 0.2, 0, 255);
      dst[i + 2] = clamp(src[bi + 2] + noise, 0, 255);
      dst[i + 3] = 255;
    }
  }

  c.putImageData(out, 0, 0);

  if (intensity > 0.45) {
    c.fillStyle = `rgba(220,255,190,${(intensity - 0.45) * 0.18})`;
    const rndLines = seededRandom(r.seed * 3);
    for (let i = 0; i < 8; i++) {
      const y = rndLines() * h;
      c.fillRect(0, y, w, Math.max(1, rndLines() * 2));
    }
  }
}
