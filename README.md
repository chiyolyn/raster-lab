# RASTER LAB

**English** | [简体中文](./README.zh-CN.md) | [Live Demo](https://chiyolyn.github.io/raster-lab/)

A local-first poster & raster-effect Canvas 2D studio built with zero-framework Vanilla ES Modules and Vite. Compose layered posters with ordered dithering, halftone, ASCII art, glitch, glass refraction, procedural screentones, and vector-sharp typography—running 100% locally in your browser with single-file offline packaging support.

> **Try it online**: https://chiyolyn.github.io/raster-lab/

---

## Features

- **4 Composable Layer Types**
  - **Image (`IM`)**: Drag-and-drop or paste images directly onto the canvas; supports Original, Duotone (custom dark/light ink), Threshold, Grayscale, Invert, White-Matte Removal, Brightness, and Contrast.
  - **Effect Region (`DX`)**: Non-destructive regional processing over layers beneath—**Ordered Dither** (`Bayer 2×2 / 4×4 / 8×8`), **Halftone** (dot/line/cross), **ASCII**, **Signal Glitch**, **Chromatic Bloom**, **Ribbed Glass**, and **Film Grain**—with custom geometric masks (Rectangle / Circle / Triangle / Diamond / Pill / Custom Polygon), rotation, and exportable technical frames.
  - **Pattern Layer (`PT`)**: First-class procedural textures—**Grid** (lines / cross), **Manga Screentone** (uniform / linear / radial gradient + angle), **Polka Dots** (staggered / orthogonal), **Diagonal Stripes**, **Scanlines**, and **Checkerboard**—switchable between **Local Region** and **Full Canvas** (auto-resizes with canvas aspect ratio).
  - **Typography (`TX`)**: Custom text layers with Google Fonts pixel/mono faces, local system font access (via Local Font Access API), and drag-and-drop `.ttf`/`.otf`/`.woff2` font persistence in IndexedDB.
- **Aspect-Preserving Canvas Presets**: Switch between `1:1`, `2:3`, `3:4`, `9:16`, or **Custom Ratio / Pixel Size** without stretching images, typography, or local regions.
- **Architectural 0px UI & Themes**:
  - Automatic Day/Night mode syncing with OS `prefers-color-scheme`, plus manual toggle (right-click the theme button to reset to system auto).
  - Built-in `EN / 中文` interface language switcher.
  - Collapsible sidebar sections, draggable layer-panel splitter (double-click to reset), and drag-handle layer reordering.
  - Additional archived palettes (`forest` light / `amber` dark) selectable at runtime via `window.__rasterTheme`.
- **100% Local & Offline-Ready**: Zero backend, zero telemetry, zero external API calls. Builds into a single self-contained `dist/index.html` via `vite-plugin-singlefile` and exports crisp full-resolution PNGs.

---

## Quick Start

### Requirements

- Node.js 18+ and npm

### Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Single-File Production Build

```bash
npm run build
```

This compiles all JavaScript, CSS, and the bundled sample asset into a standalone offline file at `dist/index.html`. On macOS, you can also double-click `START.command` to open the built file directly in your browser.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `V` | Select / Move tool |
| `M` | Draw Effect Region (`DX`) |
| `P` | Draw Pattern Layer (`PT`) |
| `T` | Add Text Layer (`TX`) |
| `Arrow Keys` / `Shift + Arrow` | Nudge selected layer by `1px` / `10px` |
| `⌘/Ctrl + Z` | Undo |
| `⌘/Ctrl + D` | Duplicate selected layer |
| `Delete` / `Backspace` | Delete selected layer |
| `⌘/Ctrl + V` | Paste image from clipboard |

---

## Project Structure

```text
raster-lab/
├── index.html                  # Application shell & inspector markup
├── package.json                # Dependencies & scripts
├── vite.config.js              # Vite + vite-plugin-singlefile build config
├── START.command               # macOS offline launcher for dist/index.html
├── docs/
│   └── design-system.md        # Visual design system & token specification
└── src/
    ├── main.js                 # App bootstrap & default composition setup
    ├── assets/
    │   └── default-sample.png  # Bundled line-art sample image
    ├── state/
    │   ├── constants.js        # Presets, font stacks & effect metadata
    │   ├── store.js            # Reactive app state & layer factories
    │   ├── history.js          # Undo stack
    │   └── actions.js          # Canvas sizing, layer & selection mutations
    ├── engine/
    │   ├── canvas.js           # Canvas lifecycle, background, zoom & coordinate mapping
    │   ├── renderer.js         # Layer compositing pipeline, masks, frames & PNG export
    │   └── effects/            # Modular Canvas 2D shaders & procedural generators
    │       ├── index.js
    │       ├── pattern.js      # Ordered dither, halftone, ASCII
    │       ├── texture.js      # Grid, screentone, polka, diagonal, scanlines, checker
    │       ├── glitch.js       # RGB split & block displacement
    │       ├── bloom.js        # Glow & chromatic aberration
    │       ├── glass.js        # Ribbed glass refraction
    │       └── noise.js        # Film grain
    ├── interaction/
    │   ├── gestures.js         # Marquee creation, drag, resize, rotate & snapping
    │   └── shortcuts.js        # Keyboard bindings, drag-and-drop & clipboard paste
    ├── ui/
    │   ├── theme.js            # System-synced Day/Night & runtime palette API
    │   ├── i18n.js             # Bilingual EN / 简体中文 runtime switcher
    │   ├── layers.js           # Layer list, drag-to-reorder, lock & visibility
    │   ├── inspector.js        # Dynamic property inspector & canvas settings
    │   ├── overlays.js         # Selection bounding boxes & alignment guides
    │   └── bindings.js         # Control event bindings & resizable sidebar splitter
    ├── services/
    │   └── fonts.js            # Local Font Access API & IndexedDB custom font store
    ├── styles/
    │   ├── main.css            # Architectural 0px grid UI & Day/Night tokens
    │   └── theme-palettes.css  # Alternate palettes (forest / amber)
    └── utils/
        ├── dom.js
        └── math.js
```

---

## Runtime Palette API

By default, both Day and Night themes use the unified Lime accent (`#AEE03B` / `#B9EC3F` paired with `#111111` ink). Two alternate palettes are included in `src/styles/theme-palettes.css` and can be toggled in DevTools:

```js
window.__rasterTheme.setLightPalette('forest'); // 'lime' | 'forest'
window.__rasterTheme.setDarkPalette('amber');   // 'lime' | 'amber'
window.__rasterTheme.setTheme('auto');          // 'auto' | 'light' | 'dark'
```

See [docs/design-system.md](./docs/design-system.md) for the full visual system specification.

---

## Contributors

- Co-contributor: [@cafe3310](https://github.com/cafe3310)

---

## License

Licensed under [CC BY-NC 4.0](./LICENSE) (Creative Commons Attribution-NonCommercial 4.0 International).

- Forks, study, modifications, and non-commercial redistribution are welcome with attribution.
- Commercial use is not permitted without prior written permission.
- Artwork you export using your own assets belongs to you; the bundled default sample image (`src/assets/default-sample.png`) is for non-commercial demo use only.
