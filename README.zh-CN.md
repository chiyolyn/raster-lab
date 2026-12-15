# RASTER LAB · 图像显影实验室

[English](./README.md) | **简体中文** | [在线体验](https://chiyolyn.github.io/raster-lab/)

一款纯本地运行的 Canvas 2D 海报与光栅显影实验工具，基于零框架 Vanilla ES Modules 与 Vite 构建。支持多图层合成、有序抖动、半调网点、ASCII 字符画、信号故障、棱镜玻璃、程序化漫画网点与网格纹理以及自定义字体排版，所有计算均在浏览器本地完成，并可一键打包为零依赖单文件离线使用。

> **在线体验**：https://chiyolyn.github.io/raster-lab/

---

## 核心特性

- **四类可自由堆叠的图层系统**
  - **图片图层（`IM`）**：支持拖入、粘贴或导入本地图片；内置原色、双色调（自定义暗部/亮部油墨）、阈值、灰度、反相、抠除白底、亮度与对比度调节。
  - **效果选区（`DX`）**：对下方合成画面进行非破坏性局部显影——内置 **有序抖动（Bayer 2×2 / 4×4 / 8×8）**、**半调网点**、**ASCII 字符**、**信号故障**、**色散溢光**、**长虹玻璃**、**胶片颗粒** 7 类效果；支持矩形/圆形/三角/菱形/胶囊/多边形遮罩、旋转与可导出技术装饰框。
  - **纹理图层（`PT`）**：独立的程序化纹理层——内置 **建筑网格（线条/十字）**、**漫画网点（均匀/线性/径向渐变 + 角度）**、**波点（错位/正交）**、**斜纹**、**扫描线**、**棋盘格** 6 类纹理；支持在「局部区域」与「铺满画布（随画布比例自动贴合）」间一键切换。
  - **文字图层（`TX`）**：支持内置像素/等宽字体、调用本机系统字体（Local Font Access API），以及导入 `.ttf` / `.otf` / `.woff2` 字体并通过 IndexedDB 本地持久化。
- **比例锁定的画布预设**：支持 `1:1`、`2:3`、`3:4`、`9:16` 及 **自定义比例 / 像素尺寸**，切换画布比例时自动保持图片、文字与局部区域原长宽比，绝不拉伸变形。
- **零圆角建筑秩序 UI 与主题系统**：
  - 自动跟随系统 `prefers-color-scheme` 切换白昼 / 暗房模式，并支持右上角手动切换（右键恢复跟随系统）。
  - 顶栏支持 **中 / EN** 实时双语切换。
  - 左侧栏背景与工具区支持折叠、可上下拖动的分界线（双击复位），图层支持左侧手柄拖拽排序与容器级拖底排序。
  - 内置归档备选配色库（白昼深绿 `forest` / 暗房暖橙晕影 `amber`），可通过 `window.__rasterTheme` 随时调用。
- **100% 本地与离线打包**：无后端、无追踪、无外部接口依赖。通过 `vite-plugin-singlefile` 打包为单个自包含 `dist/index.html`，支持导出高清 PNG。

---

## 快速开始

### 环境要求

- Node.js 18+ 及 npm

### 本地开发

```bash
npm install
npm run dev
```

打开终端输出的地址（默认 `http://localhost:5173`）即可开始创作。

### 单文件离线构建

```bash
npm run build
```

构建后会在 `dist/index.html` 生成完全自包含的离线单文件（所有 JS、CSS 与默认示例图均已内联）。在 macOS 上也可以直接双击 `START.command` 在浏览器中打开。

---

## 常用快捷键

| 快捷键 | 功能 |
| --- | --- |
| `V` | 选择 / 移动工具 |
| `M` | 框选新建效果区域（`DX`） |
| `P` | 框选新建纹理图层（`PT`） |
| `T` | 新建文字图层（`TX`） |
| `方向键` / `Shift + 方向键` | 微调当前图层 `1px` / `10px` |
| `⌘/Ctrl + Z` | 撤销 |
| `⌘/Ctrl + D` | 复制当前图层 |
| `Delete` / `Backspace` | 删除当前图层 |
| `⌘/Ctrl + V` | 粘贴剪贴板图片 |

---

## 目录结构

```text
raster-lab/
├── index.html                  # 页面结构与检查器 DOM
├── package.json                # 项目依赖与脚本
├── vite.config.js              # Vite + vite-plugin-singlefile 单文件构建配置
├── START.command               # macOS 离线快捷启动脚本
├── docs/
│   └── design-system.md        # 视觉设计规范与色彩 Token 文档
└── src/
    ├── main.js                 # 启动入口与默认示例画布初始化
    ├── assets/
    │   └── default-sample.png  # 内置线描示例图
    ├── state/
    │   ├── constants.js        # 画布预设、字体映射与效果元数据
    │   ├── store.js            # 全局状态与图层工厂函数
    │   ├── history.js          # 撤销栈
    │   └── actions.js          # 画布尺寸变换、图层与选区操作
    ├── engine/
    │   ├── canvas.js           # 画布实例、背景/渐变、缩放与坐标换算
    │   ├── renderer.js         # 主渲染管线、遮罩、装饰框与 PNG 导出
    │   └── effects/            # 独立显影算法与程序化纹理引擎
    │       ├── index.js
    │       ├── pattern.js      # 有序抖动、半调网点、ASCII
    │       ├── texture.js      # 网格、漫画网点、波点、斜纹、扫描线、棋盘格
    │       ├── glitch.js       # RGB 通道偏移与错位故障
    │       ├── bloom.js        # 溢光与色散
    │       ├── glass.js        # 长虹玻璃折射
    │       └── noise.js        # 胶片颗粒
    ├── interaction/
    │   ├── gestures.js         # 框选、拖拽、缩放、旋转与边缘吸附
    │   └── shortcuts.js        # 快捷键、文件拖入与剪贴板粘贴
    ├── ui/
    │   ├── theme.js            # 日夜主题同步与运行时配色切换
    │   ├── i18n.js             # 中 / EN 双语运行时切换器
    │   ├── layers.js           # 图层列表、拖拽排序、锁定与可见性
    │   ├── inspector.js        # 右侧动态属性检查器与画布设置
    │   ├── overlays.js         # 画布选框、手柄与参考线
    │   └── bindings.js         # 控件事件绑定与侧栏可调分界线
    ├── services/
    │   └── fonts.js            # 本机字体读取与 IndexedDB 字体持久化
    ├── styles/
    │   ├── main.css            # 零圆角建筑秩序 UI 与日夜主色 Token
    │   └── theme-palettes.css  # 备选配色库（forest / amber）
    └── utils/
        ├── dom.js
        └── math.js
```

---

## 运行时备选配色 API

默认日夜模式统一采用高对比青柠强调色（`#AEE03B` / `#B9EC3F` 配 `#111111` 纯黑字）。`src/styles/theme-palettes.css` 同时保留了两套备选配色，可在浏览器控制台随时切换：

```js
window.__rasterTheme.setLightPalette('forest'); // 'lime' | 'forest'
window.__rasterTheme.setDarkPalette('amber');   // 'lime' | 'amber'
window.__rasterTheme.setTheme('auto');          // 'auto' | 'light' | 'dark'
```

完整视觉规则见 [docs/design-system.md](./docs/design-system.md)。

---

## 贡献者

- Co-contributor：[@cafe3310](https://github.com/cafe3310)

---

## 许可协议

本项目采用 [CC BY-NC 4.0](./LICENSE)（知识共享 署名-非商业性使用 4.0 国际许可协议）授权：

- 欢迎非商用学习、Fork、修改与二次创作，保留署名即可。
- 禁止未经书面授权的商业用途。
- 你使用自有素材导出的成品归你本人所有；内置示例图（`src/assets/default-sample.png`）仅作非商用演示使用。
