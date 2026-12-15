import { luminance } from '../../utils/math.js';
import { auxCanvas, auxCtx, cropCanvas } from '../canvas.js';

export function drawBloom(c, r, w, h) {
  auxCanvas.width = w;
  auxCanvas.height = h;
  auxCtx.drawImage(cropCanvas, 0, 0);

  const light = auxCtx.getImageData(0, 0, w, h);
  const threshold = r.threshold / 100;

  for (let i = 0; i < light.data.length; i += 4) {
    const l = luminance(light.data[i], light.data[i + 1], light.data[i + 2]);
    light.data[i + 3] = l <= threshold
      ? 0
      : Math.round((255 * (l - threshold)) / Math.max(0.01, 1 - threshold));
  }

  auxCtx.putImageData(light, 0, 0);
  c.clearRect(0, 0, w, h);
  c.save();
  c.globalAlpha = 0.82;
  c.filter = `contrast(${r.contrast}%)`;
  c.drawImage(cropCanvas, 0, 0);

  c.globalCompositeOperation = 'screen';
  c.globalAlpha = 0.9;
  c.filter = `blur(${Math.max(2, r.size * 1.6)}px) brightness(1.3)`;
  c.drawImage(auxCanvas, 0, 0);
  c.globalAlpha = 0.45;
  c.drawImage(auxCanvas, 0, 0);
  c.restore();
}
