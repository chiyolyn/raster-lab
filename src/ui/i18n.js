import { $, $$ } from '../utils/dom.js';
import { EFFECT_NAMES, PATTERN_NAMES } from '../state/constants.js';
import { selected, state } from '../state/store.js';
import { syncInspector } from './inspector.js';
import { updateRegionBoxes } from './overlays.js';

const LANG_KEY = 'raster-lab-lang';

const EFFECT_EN = {
  dither: 'Ordered Dither',
  halftone: 'Halftone Dots',
  ascii: 'ASCII Raster',
  glitch: 'Signal Glitch',
  bloom: 'Diffuse Bloom',
  glass: 'Frosted Glass',
  noise: 'Film Grain',
};

const PATTERN_EN = {
  grid: 'Grid',
  screentone: 'Screentone',
  polka: 'Polka Dots',
  diagonal: 'Diagonal',
  scan: 'Scanlines',
  checker: 'Checker',
};

const STRINGS = {
  zh: {
    brandName: '图像显影实验室',
    brandSub: 'RASTER LAB',
    origVer: '原版',
    v2Ver: 'V2 · 秩序日夜版',
    undo: '撤销',
    exportPng: '导出 PNG',
    day: '白昼',
    dark: '暗房',
    limeB: '青柠 B',
    forestA: '深绿 A',
    darkLime: '青柠暗房',
    darkAmber: '暖橙晕影',
    bgTitle: '背景',
    solid: '纯色',
    gradient: '渐变',
    baseColor: '背景底色',
    endColor: '渐变终色',
    gradientAngle: '渐变角度',
    toolsTitle: '创建与编辑',
    toolSelect: '选择',
    toolEffect: '效果',
    toolPattern: '纹理',
    toolText: '文字',
    toolImage: '图片',
    layersTitle: '图层',
    copy: '复制',
    reset: '重置',
    del: '删除',
    preview: '预览',
    exitPreview: '退出预览',
    compare: '仅背景',
    fit: '适应',
    dropTitle: '释放以添加图片图层',
    dropSub: 'JPG / PNG / WEBP · 纯本地处理',
    canvasSettings: '画布设置',
    backToLayer: '返回图层',
    noLayer: '未选中图层',
    multiSelected: (n) => `已选 ${n} 个图层`,
    dragReorder: '按住上下拖动排序',
    lockPos: '未锁定 · 点击锁定位置',
    unlockPos: '已锁定 · 点击解锁位置',
    hideLayer: '显示中 · 点击隐藏',
    showLayer: '已隐藏 · 点击显示',
    decorFrameChild: '└ 装饰框',
    exporting: '导出中',
    toastLocked: '位置、尺寸与旋转已锁定',
    toastUnlocked: '图层已解锁',
    toastLayerReordered: '图层顺序已更新',
    // Inspector sections
    secEffect: '显影方式',
    secGeometry: '区域几何',
    secEffectParams: '效果参数',
    secInk: '墨色',
    secFrame: '成品装饰框',
    secPattern: '纹理图案',
    secScope: '覆盖范围与几何',
    secPatternParams: '纹理参数',
    secPatternInk: '纹理配色',
    secText: '像素文字',
    secTextStyle: '文字样式',
    secImage: '图片图层',
    secTransform: '位置与变换',
    secFormat: '画布比例',
    secPaper: '纸面质感与快捷底纹',
    // Labels
    maskShape: '区域形状',
    rotation: '旋转角度',
    snapEdge: '拖动吸附到边缘与中心',
    alignCanvas: '对齐画布',
    alignSingle: '单选对齐画布',
    alignMulti: '多选相互对齐',
    geomHintSingle: 'Shift 点击可多选；Shift 拖动四角等比缩放。单选对齐以画布为基准。',
    geomHintMulti: (n) => `已选 ${n} 个效果框：W / H 同步应用到全部所选框。`,
    algorithm: '抖动算法',
    contrast: '对比度',
    rgbShift: 'RGB 偏移',
    dotShape: '点阵形态',
    charset: '字符集 · 由暗至亮',
    randomSeed: '重新生成',
    seedGlitch: '故障随机序列',
    seedGeneric: '随机序列',
    effectOpacity: '效果混合',
    colorSource: '提取原色',
    colorMono: '单色印刷',
    fgColor: '前景色',
    bgColor: '底色',
    transparentInk: '透明底 · 仅绘制油墨',
    decorToggle: '在画面中显示并导出装饰框',
    decorColor: '框线配色',
    decorWidth: '框线粗细',
    decorDash: '虚线框',
    decorHandles: '显示八个角点 / 边点',
    decorHandleSize: '控制点尺寸',
    decorLabel: '显示编号标签',
    decorLabelText: '标签文字 · 留空使用编号',
    autoPlaceholder: '自动编号',
    // Pattern
    scopeLocal: '局部区域',
    scopeFull: '铺满画布',
    patternFullNote: '已铺满整张画布，切换画布比例时自动跟随；切回「局部区域」可自由裁切。',
    gridStyle: '网格样式',
    gridLines: '标准方格',
    gridCross: '十字准星',
    toneMode: '网点分布',
    toneUniform: '均匀',
    toneLinear: '线性渐变',
    toneRadial: '径向渐变',
    toneAngle: '网角角度',
    toneGradAngle: '渐变方向',
    toneGradStart: '最密起点',
    toneGradEnd: '消散终点',
    polkaStagger: '错行排列（砖墙波点）',
    opacity: '不透明度',
    blendMode: '混合模式',
    patternInk: '纹样色',
    transparentPattern: '透明底 · 仅绘制纹样',
    // Text
    textContent: '文字内容 · 支持换行',
    fontFamily: '字体',
    readSystemFonts: '读取本机字体',
    importFontFile: '导入字体文件',
    fontStatusDefault: 'TTF / OTF / WOFF · 文件仅保存在本机',
    fontSize: '字号',
    lineHeight: '行高',
    letterSpacing: '字距',
    horizontal: '横排',
    vertical: '竖排',
    textColor: '字色',
    textBgColor: '底块',
    showTextBg: '显示底块',
    // Image
    imagePreset: '颜色风格',
    brightness: '亮度',
    removeWhite: '抠除白底',
    invertImage: '反相',
    toneMapLabel: '双色调 / 二值化映射色',
    toneMapHint: '改色自动生效',
    darkColor: '暗部',
    lightColor: '亮部',
    imageSnap: '吸附画布边缘与中心',
    centerAsset: '居中适配画布',
    // Canvas
    preset11: '方形 1:1',
    preset23: '竖版 2:3',
    preset34: '小红书 3:4 标准',
    preset916: '竖屏全画幅 9:16',
    customRatioTitle: '自定义比例 / 像素',
    ratioW: '比W',
    ratioH: '比H',
    applyCustom: '应用自定义画布',
    paperNoise: '纸质颗粒噪点',
    quickGrid: '＋ 全画布网格',
    quickTone: '＋ 全画布网点',
    tipHtml: '<kbd>V</kbd> 选择 · <kbd>M</kbd> 效果 · <kbd>P</kbd> 纹理 · <kbd>T</kbd> 文字<br>Shift 拖角等比缩放 · 双击左侧分界线重置高度',
    // Dynamic effect/pattern size/threshold labels
    effectSizeLabels: { glitch: '切片高度', ascii: '字符间距', bloom: '弥散半径', glass: '模糊强度', noise: '颗粒尺寸', default: '网格尺寸' },
    effectThresholdLabels: { glitch: '故障强度', bloom: '发光阈值', glass: '折射强度', noise: '噪点强度', default: '亮度阈值' },
    patternSizeLabels: { grid: '网格间距', screentone: '网点间距', polka: '波点间距', diagonal: '斜纹间距', scan: '行间距', checker: '方格尺寸' },
    patternDensityLabels: { grid: '线条粗细', screentone: '网点浓度', polka: '圆点大小', diagonal: '线条粗细', scan: '线条粗细' },
    // Select options
    optAlgo: { bayer4: 'Bayer 4×4 · 有序', bayer8: 'Bayer 8×8 · 细腻', floyd: 'Floyd–Steinberg · 误差扩散', atkinson: 'Atkinson · 复古高光' },
    optBlend: { multiply: '正片叠底 · 透出线稿', 'source-over': '正常覆盖', screen: '滤色', overlay: '叠加', difference: '差值' },
    optImgPreset: { original: '原色', grayscale: '灰度', 'high-contrast': '高对比', threshold: '二值化', duotone: '双色调' },
    // Cards
    effectCards: {
      dither: ['有序抖动', 'DITHER'],
      halftone: ['半调网点', 'HALF'],
      ascii: ['字符显影', 'ASCII'],
      glitch: ['信号故障', 'GLITCH'],
      bloom: ['弥散柔光', 'BLOOM'],
      glass: ['毛玻璃', 'GLASS'],
      noise: ['颗粒噪点', 'NOISE'],
    },
    patternCards: {
      grid: ['网格', 'GRID'],
      screentone: ['漫画网点', 'TONE'],
      polka: ['波点', 'POLKA'],
      diagonal: ['斜纹', 'DIAG'],
      scan: ['扫描线', 'SCAN'],
      checker: ['棋盘格', 'CHECK'],
    },
  },
  en: {
    brandName: 'RASTER LAB',
    brandSub: 'OPTICAL PRINT STUDIO',
    origVer: 'Original',
    v2Ver: 'V2 · Studio',
    undo: 'Undo',
    exportPng: 'Export PNG',
    day: 'Day',
    dark: 'Dark',
    limeB: 'Lime B',
    forestA: 'Green A',
    darkLime: 'Lime Dark',
    darkAmber: 'Amber Glow',
    bgTitle: 'Background',
    solid: 'Solid',
    gradient: 'Gradient',
    baseColor: 'Base',
    endColor: 'End',
    gradientAngle: 'Angle',
    toolsTitle: 'Create & Edit',
    toolSelect: 'Select',
    toolEffect: 'Effect',
    toolPattern: 'Pattern',
    toolText: 'Text',
    toolImage: 'Image',
    layersTitle: 'Layers',
    copy: 'Copy',
    reset: 'Reset',
    del: 'Delete',
    preview: 'Preview',
    exitPreview: 'Exit',
    compare: 'Base',
    fit: 'Fit',
    dropTitle: 'Drop to add image layer',
    dropSub: 'JPG / PNG / WEBP · Processed locally',
    canvasSettings: 'Canvas',
    backToLayer: 'Layer',
    noLayer: 'No Selection',
    multiSelected: (n) => `${n} Layers Selected`,
    dragReorder: 'Drag up or down to reorder',
    lockPos: 'Unlocked · Click to lock position',
    unlockPos: 'Locked · Click to unlock position',
    hideLayer: 'Visible · Click to hide',
    showLayer: 'Hidden · Click to show',
    decorFrameChild: '└ Frame',
    exporting: 'Export',
    toastLocked: 'Layer position locked',
    toastUnlocked: 'Layer unlocked',
    toastLayerReordered: 'Layer order updated',
    // Inspector sections
    secEffect: 'Effect Mode',
    secGeometry: 'Geometry',
    secEffectParams: 'Parameters',
    secInk: 'Ink & Tone',
    secFrame: 'Export Frame',
    secPattern: 'Pattern Type',
    secScope: 'Scope & Geometry',
    secPatternParams: 'Pattern Params',
    secPatternInk: 'Pattern Ink',
    secText: 'Pixel Typography',
    secTextStyle: 'Text Style',
    secImage: 'Image Treatment',
    secTransform: 'Transform',
    secFormat: 'Canvas Format',
    secPaper: 'Paper & Quick Patterns',
    // Labels
    maskShape: 'Mask Shape',
    rotation: 'Rotation',
    snapEdge: 'Snap to edges & center',
    alignCanvas: 'Align to Canvas',
    alignSingle: 'Align to Canvas',
    alignMulti: 'Align Selection',
    geomHintSingle: 'Shift-click to multi-select; Shift-drag corners to lock ratio.',
    geomHintMulti: (n) => `${n} regions selected: W / H applies to all.`,
    algorithm: 'Dither Algorithm',
    contrast: 'Contrast',
    rgbShift: 'RGB Shift',
    dotShape: 'Dot Glyph',
    charset: 'Charset · Dark to Light',
    randomSeed: 'Reseed',
    seedGlitch: 'Glitch Seed',
    seedGeneric: 'Random Seed',
    effectOpacity: 'Blend Opacity',
    colorSource: 'Source Color',
    colorMono: 'Monochrome',
    fgColor: 'Ink FG',
    bgColor: 'Paper BG',
    transparentInk: 'Transparent BG · Ink only',
    decorToggle: 'Show & export decorative frame',
    decorColor: 'Stroke Color',
    decorWidth: 'Stroke Width',
    decorDash: 'Dashed Stroke',
    decorHandles: 'Corner & edge ticks',
    decorHandleSize: 'Tick Size',
    decorLabel: 'Index Tag',
    decorLabelText: 'Custom Tag · Empty for auto',
    autoPlaceholder: 'Auto ID',
    // Pattern
    scopeLocal: 'Local Box',
    scopeFull: 'Full Canvas',
    patternFullNote: 'Covers the entire canvas and follows aspect ratio presets automatically.',
    gridStyle: 'Grid Style',
    gridLines: 'Orthogonal',
    gridCross: 'Crosshairs',
    toneMode: 'Distribution',
    toneUniform: 'Uniform',
    toneLinear: 'Linear',
    toneRadial: 'Radial',
    toneAngle: 'Screen Angle',
    toneGradAngle: 'Gradient Angle',
    toneGradStart: 'Dense Start',
    toneGradEnd: 'Fade End',
    polkaStagger: 'Staggered offset rows',
    opacity: 'Opacity',
    blendMode: 'Blend Mode',
    patternInk: 'Pattern Ink',
    transparentPattern: 'Transparent BG · Ink only',
    // Text
    textContent: 'Content · Multiline',
    fontFamily: 'Font Family',
    readSystemFonts: 'System Fonts',
    importFontFile: 'Import Font',
    fontStatusDefault: 'TTF / OTF / WOFF · Stored locally only',
    fontSize: 'Font Size',
    lineHeight: 'Line Height',
    letterSpacing: 'Tracking',
    horizontal: 'Horizontal',
    vertical: 'Vertical',
    textColor: 'Text FG',
    textBgColor: 'Block BG',
    showTextBg: 'Show background block',
    // Image
    imagePreset: 'Color Mode',
    brightness: 'Brightness',
    removeWhite: 'Knock out white',
    invertImage: 'Invert',
    toneMapLabel: 'Duotone / Threshold Colors',
    toneMapHint: 'Auto-applies',
    darkColor: 'Shadows',
    lightColor: 'Highlights',
    imageSnap: 'Snap to canvas edges',
    centerAsset: 'Fit & Center to Canvas',
    // Canvas
    preset11: 'Square 1:1',
    preset23: 'Portrait 2:3',
    preset34: 'Editorial 3:4',
    preset916: 'Vertical 9:16',
    customRatioTitle: 'Custom Ratio / Size',
    ratioW: 'RW',
    ratioH: 'RH',
    applyCustom: 'Apply Custom Canvas',
    paperNoise: 'Paper Grain Noise',
    quickGrid: '+ Full Grid',
    quickTone: '+ Full Tone',
    tipHtml: '<kbd>V</kbd> Select · <kbd>M</kbd> Effect · <kbd>P</kbd> Pattern · <kbd>T</kbd> Text<br>Shift-drag corners for aspect lock · Double-click splitter to reset',
    // Dynamic effect/pattern size/threshold labels
    effectSizeLabels: { glitch: 'Slice Height', ascii: 'Char Pitch', bloom: 'Bloom Radius', glass: 'Blur Strength', noise: 'Grain Size', default: 'Cell Size' },
    effectThresholdLabels: { glitch: 'Intensity', bloom: 'Glow Threshold', glass: 'Refraction', noise: 'Noise Amount', default: 'Threshold' },
    patternSizeLabels: { grid: 'Grid Pitch', screentone: 'Dot Pitch', polka: 'Dot Pitch', diagonal: 'Stripe Pitch', scan: 'Line Pitch', checker: 'Tile Size' },
    patternDensityLabels: { grid: 'Line Weight', screentone: 'Dot Density', polka: 'Dot Size', diagonal: 'Line Weight', scan: 'Line Weight' },
    // Select options
    optAlgo: { bayer4: 'Bayer 4×4 · Ordered', bayer8: 'Bayer 8×8 · Fine', floyd: 'Floyd–Steinberg · Diffuse', atkinson: 'Atkinson · Retro' },
    optBlend: { multiply: 'Multiply · Keep Lines', 'source-over': 'Normal', screen: 'Screen', overlay: 'Overlay', difference: 'Difference' },
    optImgPreset: { original: 'Original', grayscale: 'Grayscale', 'high-contrast': 'High Contrast', threshold: 'Threshold', duotone: 'Duotone' },
    // Cards
    effectCards: {
      dither: ['Dither', ''],
      halftone: ['Halftone', ''],
      ascii: ['ASCII', ''],
      glitch: ['Glitch', ''],
      bloom: ['Bloom', ''],
      glass: ['Glass', ''],
      noise: ['Grain', ''],
    },
    patternCards: {
      grid: ['Grid', ''],
      screentone: ['Screentone', ''],
      polka: ['Polka Dots', ''],
      diagonal: ['Diagonal', ''],
      scan: ['Scanlines', ''],
      checker: ['Checker', ''],
    },
  },
};

let currentLang = 'zh';
try {
  const saved = localStorage.getItem(LANG_KEY);
  if (saved === 'en' || saved === 'zh') currentLang = saved;
} catch {
  // ignore
}

function setText(selector, text) {
  const el = $(selector);
  if (el && text != null) el.textContent = text;
}

function setSelectOptions(selector, map) {
  const select = $(selector);
  if (!select || !map) return;
  [...select.options].forEach((opt) => {
    if (map[opt.value]) opt.textContent = map[opt.value];
  });
}

function t(key, ...args) {
  const dict = STRINGS[currentLang] || STRINGS.zh;
  const val = dict[key];
  return typeof val === 'function' ? val(...args) : val ?? key;
}

function getLayerName(r) {
  if (r.kind === 'text') return r.text.split('\n')[0] || (currentLang === 'en' ? 'Text' : '像素文字');
  if (r.kind === 'image') return r.name;
  if (r.kind === 'pattern') return currentLang === 'en' ? (PATTERN_EN[r.patternType] || 'Pattern') : (PATTERN_NAMES[r.patternType] || '纹理');
  return currentLang === 'en' ? (EFFECT_EN[r.effect] || 'Effect') : (EFFECT_NAMES[r.effect] || '效果');
}

function refreshDynamic() {
  const dict = STRINGS[currentLang];
  const r = selected();

  if (r && r.kind === 'effect') {
    setText('#sizeLabel', dict.effectSizeLabels[r.effect] || dict.effectSizeLabels.default);
    const thLabel = $('#thresholdControl label');
    if (thLabel) thLabel.textContent = dict.effectThresholdLabels[r.effect] || dict.effectThresholdLabels.default;
    const seedSpan = $('#seedControl span');
    if (seedSpan) seedSpan.textContent = r.effect === 'glitch' ? dict.seedGlitch : dict.seedGeneric;
    setText('#alignLabel', state.selectedIds.size > 1 ? dict.alignMulti : dict.alignSingle);
    setText('#geometryHint', state.selectedIds.size > 1 ? dict.geomHintMulti(state.selectedIds.size) : dict.geomHintSingle);
  }

  if (r && r.kind === 'pattern') {
    setText('#patternSizeLabel', dict.patternSizeLabels[r.patternType] || dict.patternSizeLabels.grid);
    setText('#patternDensityLabel', dict.patternDensityLabels[r.patternType] || dict.patternDensityLabels.grid);
  }

  const previewBtn = $('#previewBtn');
  if (previewBtn) {
    previewBtn.textContent = state.previewMode ? dict.exitPreview : dict.preview;
  }

  // Sync theme/palette buttons
  const themeLabel = $('#themeToggleBtn .theme-label');
  if (themeLabel) {
    const isDark = document.documentElement.dataset.theme === 'dark';
    themeLabel.textContent = isDark ? dict.dark : dict.day;
  }
  const palLabel = $('#paletteToggleBtn .palette-label');
  if (palLabel) {
    const isDark = document.documentElement.dataset.theme === 'dark';
    if (isDark) {
      const isAmber = document.documentElement.dataset.darkPalette === 'amber';
      palLabel.textContent = isAmber ? dict.darkAmber : dict.darkLime;
    } else {
      const isForest = document.documentElement.dataset.lightPalette === 'forest';
      palLabel.textContent = isForest ? dict.forestA : dict.limeB;
    }
  }
}

function applyStaticStrings() {
  const d = STRINGS[currentLang];
  document.documentElement.lang = currentLang === 'en' ? 'en' : 'zh-CN';
  document.documentElement.dataset.lang = currentLang;

  setText('.brand-name', d.brandName);
  setText('.brand-sub', d.brandSub);
  const switcherLinks = $$('.vi-switcher a');
  if (switcherLinks[0]) switcherLinks[0].textContent = d.origVer;
  if (switcherLinks[1]) switcherLinks[1].textContent = d.v2Ver;

  setText('#undoBtn', d.undo);
  const exportBtn = $('#exportBtn');
  if (exportBtn) {
    const svg = exportBtn.querySelector('svg');
    exportBtn.textContent = `${d.exportPng} `;
    if (svg) exportBtn.appendChild(svg);
  }

  // Left Rail
  setText('#bgSection .left-title strong', d.bgTitle);
  setText('#solidBackground', d.solid);
  setText('#gradientBackground', d.gradient);
  setText('#paperColor + span', d.baseColor);
  setText('#paperColor2 + span', d.endColor);
  setText('label[for="gradientAngleRange"]', d.gradientAngle);

  setText('#toolsSection .left-title strong', d.toolsTitle);
  setText('#selectTool .tool-label', d.toolSelect);
  setText('#marqueeTool .tool-label', d.toolEffect);
  setText('#patternBtn .tool-label', d.toolPattern);
  setText('#textBtn .tool-label', d.toolText);
  setText('#assetBtn .tool-label', d.toolImage);

  setText('#layersSection .left-title strong', d.layersTitle);
  setText('#duplicateBtn', d.copy);
  setText('#resetRegionBtn', d.reset);
  setText('#deleteBtn', d.del);

  // Workspace head
  setText('#compareBtn', d.compare);
  setText('#zoomFit', d.fit);
  setText('#dropHint strong', d.dropTitle);
  setText('#dropHint span', d.dropSub);

  // Effect Inspector
  const effSections = $$('#effectInspector .section-title h2');
  [d.secEffect, d.secGeometry, d.secEffectParams, d.secInk, d.secFrame].forEach((text, i) => {
    if (effSections[i]) effSections[i].textContent = text;
  });
  Object.entries(d.effectCards).forEach(([key, [title, en]]) => {
    const el = $(`.effect-btn[data-effect="${key}"] .effect-name`);
    if (el) el.innerHTML = en ? `${title}<span class="effect-en">${en}</span>` : title;
  });
  const effectMaskSpan = $$('#geometrySection .control .control-label span')[0];
  if (effectMaskSpan) effectMaskSpan.textContent = d.maskShape;
  setText('label[for="effectRotationRange"]', d.rotation);
  setText('label[for="snapEnabled"]', d.snapEdge);
  setText('label[for="algorithmSelect"]', d.algorithm);
  setSelectOptions('#algorithmSelect', d.optAlgo);
  setText('label[for="contrastRange"]', d.contrast);
  setText('label[for="shiftRange"]', d.rgbShift);
  setText('#shapeControl .control-label span', d.dotShape);
  setText('label[for="charsetInput"]', d.charset);
  setText('#randomSeed', `↻ ${d.randomSeed}`);
  setText('label[for="opacityRange"]', d.effectOpacity);
  setText('[data-color-mode="source"]', d.colorSource);
  setText('[data-color-mode="mono"]', d.colorMono);
  setText('#fgColor + span', d.fgColor);
  setText('#bgColor + span', d.bgColor);
  setText('label[for="transparentBg"]', d.transparentInk);
  setText('label[for="decorEnabled"]', d.decorToggle);
  setText('#decorColor + span', d.decorColor);
  setText('label[for="decorWidthRange"]', d.decorWidth);
  setText('label[for="decorDash"]', d.decorDash);
  setText('label[for="decorHandles"]', d.decorHandles);
  setText('label[for="decorHandleSizeRange"]', d.decorHandleSize);
  setText('label[for="decorLabel"]', d.decorLabel);
  setText('label[for="decorLabelText"]', d.decorLabelText);
  if ($('#decorLabelText')) $('#decorLabelText').placeholder = d.autoPlaceholder;

  // Pattern Inspector
  const patSections = $$('#patternInspector .section-title h2');
  [d.secPattern, d.secScope, d.secPatternParams, d.secPatternInk, d.secFrame].forEach((text, i) => {
    if (patSections[i]) patSections[i].textContent = text;
  });
  Object.entries(d.patternCards).forEach(([key, [title, en]]) => {
    const el = $(`.effect-btn[data-pattern="${key}"] .effect-name`);
    if (el) el.innerHTML = en ? `${title}<span class="effect-en">${en}</span>` : title;
  });
  setText('#patternLocalBtn', d.scopeLocal);
  setText('#patternFullBtn', d.scopeFull);
  setText('#patternFullNote', d.patternFullNote);
  const patControls = $$('#patternGeometryControls .control .control-label span');
  if (patControls[0]) patControls[0].textContent = d.maskShape;
  setText('label[for="patternRotationRange"]', d.rotation);
  const patAlignLabel = $$('#patternGeometryControls .control:last-child .control-label span')[0];
  if (patAlignLabel) patAlignLabel.textContent = d.alignCanvas;
  setText('#gridStyleControl .control-label span', d.gridStyle);
  setText('[data-grid-style="lines"]', d.gridLines);
  setText('[data-grid-style="cross"]', d.gridCross);
  setText('#toneModeControl .control-label span', d.toneMode);
  setText('[data-tone-mode="uniform"]', d.toneUniform);
  setText('[data-tone-mode="linear"]', d.toneLinear);
  setText('[data-tone-mode="radial"]', d.toneRadial);
  setText('label[for="toneAngleRange"]', d.toneAngle);
  setText('label[for="toneGradAngleRange"]', d.toneGradAngle);
  setText('label[for="toneGradStartRange"]', d.toneGradStart);
  setText('label[for="toneGradEndRange"]', d.toneGradEnd);
  setText('label[for="polkaStagger"]', d.polkaStagger);
  setText('label[for="patternOpacityRange"]', d.opacity);
  setText('label[for="patternBlend"]', d.blendMode);
  setSelectOptions('#patternBlend', d.optBlend);
  setText('#patternColor + span', d.patternInk);
  setText('#patternBg + span', d.bgColor);
  setText('label[for="patternTransparentBg"]', d.transparentPattern);
  setText('label[for="patternDecorEnabled"]', d.decorToggle);
  setText('#patternDecorColor + span', d.decorColor);
  setText('label[for="patternDecorWidthRange"]', d.decorWidth);
  setText('label[for="patternDecorDash"]', d.decorDash);
  setText('label[for="patternDecorHandles"]', d.decorHandles);
  setText('label[for="patternDecorHandleSizeRange"]', d.decorHandleSize);
  setText('label[for="patternDecorLabel"]', d.decorLabel);
  setText('label[for="patternDecorLabelText"]', d.decorLabelText);
  if ($('#patternDecorLabelText')) $('#patternDecorLabelText').placeholder = d.autoPlaceholder;

  // Text Inspector
  const txtSections = $$('#textInspector .section-title h2');
  [d.secText, d.secTextStyle].forEach((text, i) => {
    if (txtSections[i]) txtSections[i].textContent = text;
  });
  setText('label[for="textContent"]', d.textContent);
  setText('label[for="fontFamily"]', d.fontFamily);
  setText('#systemFontBtn', d.readSystemFonts);
  setText('#fontFileBtn', d.importFontFile);
  setText('#fontStatus', d.fontStatusDefault);
  setText('label[for="fontSizeRange"]', d.fontSize);
  setText('label[for="lineHeightRange"]', d.lineHeight);
  setText('label[for="letterSpacingRange"]', d.letterSpacing);
  setText('#horizontalText', d.horizontal);
  setText('#verticalText', d.vertical);
  setText('#textColor + span', d.textColor);
  setText('#textBgColor + span', d.textBgColor);
  setText('label[for="textShowBg"]', d.showTextBg);
  setText('label[for="rotationRange"]', d.rotation);
  setText('label[for="textOpacityRange"]', d.opacity);

  // Image Inspector
  const imgSections = $$('#imageInspector .section-title h2');
  [d.secImage, d.secTransform].forEach((text, i) => {
    if (imgSections[i]) imgSections[i].textContent = text;
  });
  setText('label[for="imagePreset"]', d.imagePreset);
  setSelectOptions('#imagePreset', d.optImgPreset);
  setText('label[for="brightnessRange"]', d.brightness);
  setText('label[for="imageContrastRange"]', d.contrast);
  setText('label[for="removeWhite"]', d.removeWhite);
  setText('label[for="invertImage"]', d.invertImage);
  setText('#toneMapLabel', d.toneMapLabel);
  setText('#toneMapHint', d.toneMapHint);
  setText('#darkColor + span', d.darkColor);
  setText('#lightColor + span', d.lightColor);
  setText('label[for="imageSnapEnabled"]', d.imageSnap);
  setText('label[for="imageRotationRange"]', d.rotation);
  setText('label[for="imageOpacityRange"]', d.opacity);
  setText('#centerAsset', d.centerAsset);

  // Canvas Inspector
  const cvsSections = $$('#canvasInspector .section-title h2');
  [d.secFormat, d.secPaper].forEach((text, i) => {
    if (cvsSections[i]) cvsSections[i].textContent = text;
  });
  const setPresetLabel = (preset, label) => {
    const btn = $(`.preset-btn[data-preset="${preset}"]`);
    if (!btn) return;
    const span = btn.querySelector('span');
    btn.textContent = label;
    if (span) btn.appendChild(span);
  };
  setPresetLabel('1:1', d.preset11);
  setPresetLabel('2:3', d.preset23);
  setPresetLabel('3:4', d.preset34);
  setPresetLabel('9:16', d.preset916);
  setText('#customCanvasTitle', d.customRatioTitle);
  setText('#ratioWLabel', d.ratioW);
  setText('#ratioHLabel', d.ratioH);
  setText('#applyCustomCanvasBtn', d.applyCustom);
  setText('label[for="paperNoiseRange"]', d.paperNoise);
  setText('#quickFullGridBtn', d.quickGrid);
  setText('#quickFullToneBtn', d.quickTone);

  const tipEl = $('.inspector > .section:last-child .tip');
  if (tipEl) tipEl.innerHTML = d.tipHtml;

  const ghLink = $('#githubLink');
  if (ghLink) {
    ghLink.title = currentLang === 'zh' ? 'GitHub 仓库' : 'GitHub Repository';
  }

  const langBtn = $('#langToggleBtn');
  if (langBtn) {
    langBtn.textContent = currentLang === 'zh' ? 'EN' : '中';
    langBtn.title = currentLang === 'zh' ? 'Switch interface to English' : '切换为中文界面';
  }
}

function setLanguage(lang) {
  currentLang = lang === 'en' ? 'en' : 'zh';
  try {
    localStorage.setItem(LANG_KEY, currentLang);
  } catch {
    // ignore
  }
  applyStaticStrings();
  syncInspector();
  updateRegionBoxes();
  refreshDynamic();
}

window.__rasterI18n = {
  get lang() { return currentLang; },
  t,
  layerName: getLayerName,
  refreshDynamic,
  setLanguage,
};

function initI18n() {
  applyStaticStrings();
  refreshDynamic();

  const btn = $('#langToggleBtn');
  if (btn) {
    btn.addEventListener('click', () => {
      setLanguage(currentLang === 'zh' ? 'en' : 'zh');
    });
  }
}

initI18n();
