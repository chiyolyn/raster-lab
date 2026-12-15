import { clamp } from '../../utils/math.js';

function drawGridPattern(c, r, w, h) {
  const size = Math.max(6, r.size);
  const lineWidth = Math.max(1, (r.density / 100) * Math.min(size * 0.28, 12));
  c.strokeStyle = r.color;
  c.lineWidth = lineWidth;

  if (r.gridStyle === 'cross') {
    const arm = Math.max(3, Math.min(size * 0.24, 14));
    c.beginPath();
    for (let y = size / 2; y < h; y += size) {
      for (let x = size / 2; x < w; x += size) {
        c.moveTo(x - arm, y);
        c.lineTo(x + arm, y);
        c.moveTo(x, y - arm);
        c.lineTo(x, y + arm);
      }
    }
    c.stroke();
    return;
  }

  c.beginPath();
  for (let x = 0; x <= w; x += size) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  for (let y = 0; y <= h; y += size) {
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
}

function drawScreentonePattern(c, r, w, h) {
  const spacing = Math.max(4, r.size);
  const maxRadius = spacing * 0.52 * (r.density / 100);
  if (maxRadius <= 0.25) return;

  const cx = w / 2;
  const cy = h / 2;
  const screenRad = ((r.toneAngle ?? 45) * Math.PI) / 180;
  const cosS = Math.cos(screenRad);
  const sinS = Math.sin(screenRad);

  const gradRad = (((r.toneGradAngle ?? 180) - 90) * Math.PI) / 180;
  const gx = Math.cos(gradRad);
  const gy = Math.sin(gradRad);
  const halfSpan = Math.max(1, (Math.abs(w * gx) + Math.abs(h * gy)) / 2);

  const start = (r.toneGradStart ?? 10) / 100;
  const end = (r.toneGradEnd ?? 92) / 100;
  const mode = r.toneMode || 'linear';
  const maxDist = Math.max(1, Math.hypot(cx, cy));
  const halfDiag = Math.ceil(Math.hypot(w, h) / 2) + spacing;

  c.fillStyle = r.color;
  c.beginPath();

  for (let ly = -halfDiag; ly <= halfDiag; ly += spacing) {
    for (let lx = -halfDiag; lx <= halfDiag; lx += spacing) {
      const px = cx + lx * cosS - ly * sinS;
      const py = cy + lx * sinS + ly * cosS;
      if (px < -maxRadius || px > w + maxRadius || py < -maxRadius || py > h + maxRadius) continue;

      let factor = 1;
      if (mode === 'linear') {
        const proj = ((px - cx) * gx + (py - cy) * gy) / (2 * halfSpan) + 0.5;
        if (Math.abs(end - start) < 0.001) {
          factor = proj <= start ? 1 : 0;
        } else {
          factor = clamp(1 - (proj - start) / (end - start), 0, 1);
        }
      } else if (mode === 'radial') {
        const dist = Math.hypot(px - cx, py - cy) / maxDist;
        if (Math.abs(end - start) < 0.001) {
          factor = dist <= start ? 1 : 0;
        } else {
          factor = clamp(1 - (dist - start) / (end - start), 0, 1);
        }
      }

      const radius = maxRadius * Math.sqrt(factor);
      if (radius < 0.45) continue;
      c.moveTo(px + radius, py);
      c.arc(px, py, radius, 0, Math.PI * 2);
    }
  }

  c.fill();
}

function drawPolkaPattern(c, r, w, h) {
  const spacing = Math.max(6, r.size);
  const radius = Math.max(1, spacing * 0.46 * (r.density / 100));
  const stagger = r.polkaStagger !== false;

  c.fillStyle = r.color;
  c.beginPath();
  for (let row = 0, y = spacing / 2; y < h + radius; row++, y += spacing) {
    const offsetX = stagger && row % 2 === 1 ? spacing / 2 : 0;
    for (let x = offsetX; x < w + radius; x += spacing) {
      c.moveTo(x + radius, y);
      c.arc(x, y, radius, 0, Math.PI * 2);
    }
  }
  c.fill();
}

function drawDiagonalPattern(c, r, w, h) {
  const size = Math.max(6, r.size);
  c.strokeStyle = r.color;
  c.lineWidth = Math.max(1, (r.density / 100) * Math.min(size * 0.5, 18));
  c.beginPath();
  for (let offset = -h; offset < w + h; offset += size) {
    c.moveTo(offset, h);
    c.lineTo(offset + h, 0);
  }
  c.stroke();
}

function drawScanPattern(c, r, w, h) {
  const size = Math.max(4, r.size);
  c.strokeStyle = r.color;
  c.lineWidth = Math.max(1, (r.density / 100) * Math.min(size * 0.65, 16));
  c.beginPath();
  for (let y = size / 2; y < h; y += size) {
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
}

function drawCheckerPattern(c, r, w, h) {
  const size = Math.max(6, r.size);
  c.fillStyle = r.color;
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 0) {
        c.fillRect(x, y, size, size);
      }
    }
  }
}

export function drawTexture(c, r, w, h) {
  c.save();
  if (!r.transparentBg) {
    c.fillStyle = r.bg;
    c.fillRect(0, 0, w, h);
  }

  switch (r.patternType) {
    case 'screentone':
      drawScreentonePattern(c, r, w, h);
      break;
    case 'polka':
      drawPolkaPattern(c, r, w, h);
      break;
    case 'diagonal':
      drawDiagonalPattern(c, r, w, h);
      break;
    case 'scan':
      drawScanPattern(c, r, w, h);
      break;
    case 'checker':
      drawCheckerPattern(c, r, w, h);
      break;
    case 'grid':
    default:
      drawGridPattern(c, r, w, h);
      break;
  }

  c.restore();
}
