import { drawBloom } from './bloom.js';
import { drawGlass } from './glass.js';
import { drawGlitch } from './glitch.js';
import { drawNoise } from './noise.js';
import { drawPattern } from './pattern.js';

export function renderEffect(ec, r, w, h) {
  if (r.effect === 'glitch') drawGlitch(ec, r, w, h);
  else if (r.effect === 'bloom') drawBloom(ec, r, w, h);
  else if (r.effect === 'glass') drawGlass(ec, r, w, h);
  else if (r.effect === 'noise') drawNoise(ec, r, w, h);
  else drawPattern(ec, r, w, h);
}
