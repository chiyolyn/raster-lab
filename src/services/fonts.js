import { $, showToast } from '../utils/dom.js';
import { FONT_STACKS } from '../state/constants.js';
import { selected } from '../state/store.js';
import { pushHistory } from '../state/history.js';
import { fitTextDimensions, requestRender } from '../engine/renderer.js';

const FONT_DB_NAME = 'raster-lab-local-fonts';
const FONT_STORE_NAME = 'fonts';

export function registerFontFamily(family, label) {
  family = String(family || '').trim();
  if (!family) return;
  if (!FONT_STACKS[family]) {
    FONT_STACKS[family] = `"${family.replace(/["\\]/g, '')}", sans-serif`;
  }
  const select = $('#fontFamily');
  if (![...select.options].some((option) => option.value === family)) {
    const option = new Option(label || `${family} · 本机`, family);
    option.dataset.local = 'true';
    select.add(option);
  }
  return family;
}

function openFontDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(FONT_DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(FONT_STORE_NAME, { keyPath: 'name' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveImportedFont(name, data) {
  const db = await openFontDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FONT_STORE_NAME, 'readwrite');
    tx.objectStore(FONT_STORE_NAME).put({ name, data });
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function restoreImportedFonts() {
  if (!window.indexedDB) return;
  try {
    const db = await openFontDB();
    const records = await new Promise((resolve, reject) => {
      const request = db.transaction(FONT_STORE_NAME).objectStore(FONT_STORE_NAME).getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    db.close();

    for (const record of records) {
      try {
        const font = new FontFace(record.name, record.data);
        await font.load();
        document.fonts.add(font);
        registerFontFamily(record.name);
      } catch (error) {
        console.warn('Font restore failed', record.name, error);
      }
    }

    if (records.length) {
      $('#fontStatus').textContent = `已恢复 ${records.length} 个导入字体 · 仅保存在本机`;
    }
  } catch (error) {
    console.warn('Font storage unavailable', error);
  }
}

export function initFontBindings(syncInspector) {
  async function importFontFiles(files) {
    const list = [...files];
    if (!list.length) return;
    if (selected()) pushHistory();
    $('#fontStatus').textContent = '正在读取字体文件…';
    let loaded = 0;

    for (const file of list) {
      try {
        const data = await file.arrayBuffer();
        const family = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        const font = new FontFace(family, data);
        await font.load();
        document.fonts.add(font);
        registerFontFamily(family);
        await saveImportedFont(family, data);

        const r = selected();
        if (r?.kind === 'text') {
          r.fontFamily = family;
          fitTextDimensions(r);
        }
        $('#fontFamily').value = family;
        loaded++;
      } catch (error) {
        console.warn('Font import failed', file.name, error);
        showToast(`无法导入 ${file.name}`);
      }
    }

    $('#fontStatus').textContent = `本次导入 ${loaded} 个字体 · 已保存到本机`;
    syncInspector();
    requestRender();
    if (loaded) showToast(`已导入 ${loaded} 个本地字体`);
  }

  $('#fontFileBtn').addEventListener('click', () => $('#fontFileInput').click());
  $('#fontFileInput').addEventListener('change', (e) => {
    importFontFiles(e.target.files);
    e.target.value = '';
  });

  $('#systemFontBtn').addEventListener('click', async () => {
    if (!window.queryLocalFonts) {
      $('#fontStatus').textContent = '当前浏览器不支持读取字体清单，请使用「导入字体文件」。';
      showToast('请改用字体文件导入');
      return;
    }
    try {
      const fonts = await window.queryLocalFonts();
      const families = [...new Set(fonts.map((font) => font.family))].sort((a, b) => a.localeCompare(b, 'zh-CN'));
      families.forEach((family) => registerFontFamily(family));
      $('#fontStatus').textContent = `已读取 ${families.length} 个本机字体 · 可直接选择`;
      showToast(`发现 ${families.length} 个本机字体`);
    } catch {
      $('#fontStatus').textContent = '未获得字体读取权限，可改用「导入字体文件」。';
      showToast('未读取到本机字体');
    }
  });
}
