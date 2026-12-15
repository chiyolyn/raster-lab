import { clamp } from '../utils/math.js';
import { EFFECT_NAMES, PATTERN_NAMES } from './constants.js';

export const state = {
  regions: [],
  selectedId: null,
  selectedIds: new Set(),
  imageName: 'RASTER_COMPOSITION',
  tool: 'select',
  zoom: 1,
  renderQueued: false,
  comparing: false,
  previewMode: false,
  inspectorMode: 'layer',
  gesture: null,
  history: [],
  assetSequence: 0,
  dragLayerId: null,
  assets: new Map(),
  assetCache: new Map(),
  canvasSettings: {
    preset: 'custom',
    bg: '#eeeee7',
    bg2: '#69735a',
    gradient: false,
    gradientAngle: 135,
    noise: 0,
  },
};

export function selected() {
  return state.regions.find((r) => r.id === state.selectedId);
}

export function selection() {
  return state.regions.filter((r) => state.selectedIds.has(r.id));
}

export function setSingleSelection(id) {
  state.selectedId = id;
  state.selectedIds = new Set(id == null ? [] : [id]);
}

export function nextId() {
  return state.regions.reduce((n, r) => Math.max(n, r.id), 0) + 1;
}

export function defaultRegion(x, y, w, h, id = nextId()) {
  return {
    id,
    kind: 'effect',
    locked: false,
    mask: 'rect',
    rotation: 0,
    x,
    y,
    w,
    h,
    effect: 'dither',
    algorithm: 'bayer4',
    size: 7,
    threshold: 48,
    contrast: 125,
    opacity: 100,
    shape: 'cross',
    colorMode: 'mono',
    transparentBg: false,
    fg: '#edf2d8',
    bg: '#11150f',
    charset: ' .:-=+*#%@',
    shift: 8,
    seed: 17,
    visible: true,
    decorVisible: false,
    decorColor: '#c8f53f',
    decorWidth: 2,
    decorDash: false,
    decorHandles: true,
    decorHandleSize: 8,
    decorLabel: true,
    decorLabelText: '',
  };
}

export function defaultPattern(canvasWidth, canvasHeight, patternType = 'grid', fullCanvas = false, id = nextId()) {
  const w = fullCanvas ? canvasWidth : Math.round(canvasWidth * 0.56);
  const h = fullCanvas ? canvasHeight : Math.round(canvasHeight * 0.42);
  const isTone = patternType === 'screentone';
  const isPolka = patternType === 'polka';
  return {
    id,
    kind: 'pattern',
    locked: false,
    fullCanvas,
    mask: 'rect',
    rotation: 0,
    x: fullCanvas ? 0 : Math.round((canvasWidth - w) / 2),
    y: fullCanvas ? 0 : Math.round((canvasHeight - h) / 2),
    w,
    h,
    patternType,
    gridStyle: 'lines',
    toneMode: 'linear',
    toneAngle: 45,
    toneGradAngle: 180,
    toneGradStart: 10,
    toneGradEnd: 92,
    polkaStagger: true,
    size: isTone ? 12 : isPolka ? 32 : 36,
    density: isTone ? 65 : isPolka ? 42 : 20,
    color: '#171915',
    bg: '#eeeee7',
    transparentBg: true,
    opacity: isTone ? 45 : 35,
    blend: 'multiply',
    visible: true,
    decorVisible: false,
    decorColor: '#c8f53f',
    decorWidth: 2,
    decorDash: false,
    decorHandles: true,
    decorHandleSize: 8,
    decorLabel: true,
    decorLabelText: '',
  };
}

export function defaultText(canvasWidth, canvasHeight, id = nextId()) {
  const size = Math.round(clamp(canvasWidth * 0.065, 34, 82));
  return {
    id,
    kind: 'text',
    locked: false,
    name: '像素文字',
    text: 'TYPE\nTHE SIGNAL',
    x: canvasWidth * 0.2,
    y: canvasHeight * 0.72,
    w: canvasWidth * 0.6,
    h: size * 2.3,
    fontFamily: 'DotGothic16',
    fontSize: size,
    lineHeight: 1.1,
    letterSpacing: 0,
    vertical: false,
    color: '#edf2d8',
    bg: '#171915',
    showBg: false,
    rotation: 0,
    opacity: 100,
    visible: true,
  };
}

export function defaultImage(canvasWidth, canvasHeight, assetId, name, width, height, id = nextId()) {
  const maxW = canvasWidth * 0.62;
  const maxH = canvasHeight * 0.52;
  const scale = Math.min(maxW / width, maxH / height, 1);
  const w = width * scale;
  const h = height * scale;
  return {
    id,
    kind: 'image',
    locked: false,
    name,
    assetId,
    x: (canvasWidth - w) / 2,
    y: (canvasHeight - h) / 2,
    w,
    h,
    preset: 'original',
    brightness: 0,
    contrast: 100,
    removeWhite: false,
    invert: false,
    darkColor: '#171915',
    lightColor: '#edf2d8',
    rotation: 0,
    opacity: 100,
    visible: true,
  };
}

export function layerPrefix(r) {
  if (r.kind === 'text') return 'TX';
  if (r.kind === 'image') return 'IM';
  if (r.kind === 'pattern') return 'PT';
  return 'DX';
}

export function layerName(r) {
  if (r.kind === 'text') return r.text.split('\n')[0] || '像素文字';
  if (r.kind === 'image') return r.name;
  if (r.kind === 'pattern') return PATTERN_NAMES[r.patternType] || '纹理';
  return EFFECT_NAMES[r.effect];
}

export function layerSubtitle(r) {
  if (r.kind === 'text') return `${r.fontFamily} · ${r.fontSize}px`;
  if (r.kind === 'image') return `${r.preset.toUpperCase()} · ${Math.round(r.w)}×${Math.round(r.h)}`;
  if (r.kind === 'pattern') {
    const scope = r.fullCanvas ? 'FULL' : `${Math.round(r.w)}×${Math.round(r.h)}`;
    return `${(r.patternType || 'grid').toUpperCase()} · ${scope}`;
  }
  return `${(r.effect === 'dither' ? r.algorithm : r.effect)?.toUpperCase()} · ${Math.round(r.w)}×${Math.round(r.h)}`;
}
