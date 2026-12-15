import { auxCanvas, auxCtx, cropCanvas } from '../canvas.js';

export function drawGlass(c, r, w, h) {
  auxCanvas.width = w;
  auxCanvas.height = h;
  auxCtx.clearRect(0, 0, w, h);
  auxCtx.filter = `blur(${Math.max(2, r.size * 0.7)}px) contrast(${r.contrast}%) saturate(1.12)`;
  auxCtx.drawImage(cropCanvas, 0, 0);
  auxCtx.filter = 'none';

  c.clearRect(0, 0, w, h);
  c.drawImage(auxCanvas, 0, 0);

  const step = Math.max(8, r.size * 1.5);
  const intensity = r.threshold / 100;
  for (let y = 0; y < h; y += step) {
    const sh = Math.min(step, h - y);
    const dx = Math.sin((y + r.seed * 17) * 0.035) * intensity * 12;
    c.drawImage(auxCanvas, 0, y, w, sh, dx, y, w, sh);
  }

  const sheen = c.createLinearGradient(0, 0, w, 0);
  sheen.addColorStop(0, 'rgba(255,255,255,.16)');
  sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.72, 'rgba(255,255,255,.09)');
  sheen.addColorStop(1, 'rgba(255,255,255,.02)');
  c.fillStyle = sheen;
  c.fillRect(0, 0, w, h);
}
