import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build, createServer } from 'vite';
import react from '@vitejs/plugin-react';
import sharp from 'sharp';
import { BANNER_COVERS } from '../src/banner-covers.js';
import { DEVICE_CHROME, FRAMES } from '../src/layout-rules.js';

// The SSR asset scan must not switch the later export to development JSX.
process.env.NODE_ENV = 'production';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const band = path.join(root, 'band-demo');
const out = path.resolve(process.argv[2] || path.join(os.homedir(), 'Downloads/discover'));
const tmp = fs.mkdtempSync(path.join(root, 'node_modules/.discover-'));
const mimeTypes = { '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const assets = new Map();
const usedRasterFiles = new Set();
const emptyImage = 'data:image/svg+xml;base64,' + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>').toString('base64');
const standaloneOnlyAsset = file => file.includes('/xiangqing/应用详情/') || file.includes('/cards/app/');
function clearStandaloneImages(cells, placeholder) {
  return cells.map(cell => ['app', 'game', 'quickApp'].includes(cell.data.contentKind) ? {
    ...cell,
    data: {
      ...cell.data,
      iconSrc: placeholder,
      heroSrc: placeholder,
      detailPageSrc: placeholder,
      iconStrip: cell.data.iconStrip?.map(image => ({ ...image, src: placeholder })),
    },
  } : cell);
}
function inlineAsset(file) {
  if (standaloneOnlyAsset(file)) return emptyImage;
  if (/\.(png|jpe?g|webp)$/i.test(file) && !usedRasterFiles.has(file)) return emptyImage;
  if (!assets.has(file)) assets.set(file, 'data:' + mimeTypes[path.extname(file)] + ';base64,' + fs.readFileSync(file).toString('base64'));
  return assets.get(file);
}
const siteFile = url => {
  const published = path.join(root, url.startsWith('/generated/') ? url.slice(1) : 'public' + url);
  return fs.existsSync(published) ? published : path.join(root, url.slice(1));
};
const siteAsset = url => inlineAsset(siteFile(url));
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const withoutFontFiles = css => css.replace(/@font-face\s*\{[^}]*\}/gi, '');
const records = JSON.parse(fs.readFileSync(path.join(root, 'generated/device-preview/data/apps.json'), 'utf8')).apps;
const sourcePool = records.map((app, index) => {
  const first = String(app.description || app.tagline || '').split('\n').map(line => line.trim()).find(Boolean) || '';
  return {
    id: app.id || app.appId || app.bundleId || app.name, name: app.name,
    tagline: first.length > 28 ? first.slice(0, 28) + '…' : first,
    description: app.description || app.tagline || '',
    iconSrc: app.iconUrl || app.iconLocal,
    coverSrc: BANNER_COVERS.regular[index % BANNER_COVERS.regular.length],
    installCount: Number(app.installCount) || 0, sizeBytes: Number(app.sizeBytes) || 0,
  };
});
// Keep the current 96 cards and every image reachable from their detail views.
const reader = await createServer({ root: band, configFile: false, resolve: { alias: { '@': path.join(band, 'src') } }, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
try {
  const { buildBandDemoCells } = await reader.ssrLoadModule('/src/utils/cardContentFixtures.ts');
  const { assetRegistry } = await reader.ssrLoadModule('/src/utils/assetRegistry.ts');
  const collect = value => {
    if (typeof value === 'string' && /^\/(?:src\/assets|generated|banner)\//.test(value) && /\.(png|jpe?g|webp)(?:\?.*)?$/i.test(value)) {
      const url = decodeURIComponent(value.split('?')[0]);
      usedRasterFiles.add(url.startsWith('/src/assets/') ? path.join(band, url.slice(1)) : siteFile(url));
    } else if (Array.isArray(value)) value.forEach(collect);
    else if (value && typeof value === 'object') Object.values(value).forEach(collect);
  };
  collect(clearStandaloneImages(buildBandDemoCells(96, 0, sourcePool), emptyImage));
  collect([assetRegistry.detail.ranking, assetRegistry.detail.topic, assetRegistry.wallpaperTopicPool]);
} finally {
  await reader.close();
}
const imageFiles = [...usedRasterFiles].filter(file => !standaloneOnlyAsset(file));
let imageCursor = 0, originalImageBytes = 0, compressedImageBytes = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (imageCursor < imageFiles.length) {
    const file = imageFiles[imageCursor++], original = fs.readFileSync(file);
    const icon = /(?:应用icon|游戏icon|小游戏icon|media\/apps)\//.test(file);
    const detail = file.includes('/xiangqing/');
    const compressed = await sharp(original)
      .resize({ width: icon ? 192 : detail ? 1280 : 960, height: icon ? 192 : detail ? undefined : 1280, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: icon ? 90 : detail ? 85 : 76, effort: 6 }).toBuffer();
    const smaller = compressed.length < original.length;
    const bytes = smaller ? compressed : original;
    assets.set(file, 'data:' + (smaller ? 'image/webp' : mimeTypes[path.extname(file)]) + ';base64,' + bytes.toString('base64'));
    originalImageBytes += original.length; compressedImageBytes += bytes.length;
  }
}));
const pool = sourcePool.map(app => ({ ...app, iconSrc: siteAsset(app.iconSrc), coverSrc: siteAsset(app.coverSrc) }));

// Serialized into each shell document; messages work without reading across file origins.
function shellRuntime(contentCSS, contentJS, theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll('[data-theme]').forEach(node => node.dataset.theme = theme);
  const frame = document.querySelector('.dp-frame'), content = document.querySelector('.dp-content'), view = document.querySelector('.dp-embed');
  const top = Math.round(content.getBoundingClientRect().top - frame.getBoundingClientRect().top);
  const bottom = Math.round(document.querySelector('[data-slot="bottomNav"]').getBoundingClientRect().height);
  for (const key of ['--dp-embed-inset-top', '--dp-inset-top']) frame.style.setProperty(key, top + 'px');
  frame.style.setProperty('--dp-inset-bottom', bottom + 'px');
  const script = '<' + 'script>', endScript = '<' + '/script>';
  view.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>' + contentCSS + '</style></head><body><div id="root"></div>' + script + 'window.__DISCOVER_CONFIG__=' + JSON.stringify({ theme, top, bottom }) + ';' + endScript + script + contentJS.replaceAll('<' + '/script', '<\\/script') + endScript + '</body></html>';
  window.addEventListener('message', event => {
    if (event.source !== view.contentWindow) return;
    const data = event.data;
    if (data?.agui === 'topicOverlay') frame.dataset.overlay = String(Boolean(data.open));
    if (data?.agui === 'scrollState') {
      frame.style.setProperty('--dp-top-fade', data.scrolled ? '1' : '0');
      document.querySelector('.dp-scroll-top-overlay').dataset.visible = String(Boolean(data.scrolled));
      document.querySelector('.bottom-navigation-demo-overlay').style.opacity = data.scrolled && !data.atEnd ? '1' : '0';
    }
  });
}

function previewRuntime(frames, shells, shellCSS, contentCSS, contentJS, shellRuntimeSource) {
  let frame = 'phone', theme = 'light';
  const boards = document.getElementById('boards');
  function render() {
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll('[data-frame]').forEach(button => { const selected = button.dataset.frame === frame; button.classList.toggle('is-active', selected); button.setAttribute('aria-selected', selected); });
    document.querySelectorAll('[data-mode]').forEach(button => { const selected = button.dataset.mode === theme; button.classList.toggle('is-active', selected); button.setAttribute('aria-selected', selected); });
    const { id, label, width, height, kind, bezel, radius } = frames.find(item => item.id === frame);
    const padding = parseFloat(getComputedStyle(boards).paddingLeft) || 0;
    const scale = Math.min(1, (boards.clientWidth - padding * 2) / (width + bezel * 2), (boards.clientHeight - padding * 2) / (height + bezel * 2));
    const device = document.createElement('div'), viewport = document.createElement('div'), view = document.createElement('iframe');
    device.className = 'dpv-device'; device.dataset.kind = kind; device.dataset.theme = theme;
    device.style.cssText = '--dpv-outer-width:' + (width + bezel * 2) * scale + 'px;--dpv-outer-height:' + (height + bezel * 2) * scale + 'px;--dpv-bezel:' + bezel * scale + 'px;--dpv-radius:' + radius * scale + 'px;--dpv-screen-radius:' + (radius - bezel) * scale + 'px';
    viewport.className = 'dpv-viewport'; viewport.style.width = width * scale + 'px'; viewport.style.height = height * scale + 'px';
    view.width = width; view.height = height; view.style.transform = 'scale(' + scale + ')'; view.title = label + ' · 探索频道';
    const script = '<' + 'script>', endScript = '<' + '/script>';
    view.srcdoc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>' + shellCSS + '</style><style>html,body{margin:0;height:100%}</style></head><body>' + shells[id] + script + '(' + shellRuntimeSource + ')(' + [contentCSS, contentJS, theme].map(value => JSON.stringify(value).replaceAll('<', '\\u003c')).join(',') + ');' + endScript + '</body></html>';
    viewport.append(view); device.append(viewport); boards.replaceChildren(device);
  }
  document.querySelectorAll('[data-frame]').forEach(button => button.onclick = () => { frame = button.dataset.frame; render(); });
  document.querySelectorAll('[data-mode]').forEach(button => button.onclick = () => { theme = button.dataset.mode; render(); });
  window.addEventListener('resize', render);
  render();
}

try {
  fs.writeFileSync(path.join(tmp, 'entry.tsx'), `
import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import '${band}/src/styles/global.css';
import { BandGrid } from '${band}/src/components/band-grid';
import { TopicExpandProvider } from '${band}/src/components/band-grid/TopicExpandContext';
import { buildBandDemoCells } from '${band}/src/utils/cardContentFixtures';
import { setSharedApps } from '${band}/src/utils/sharedAppPool';
const pool=${JSON.stringify(pool)};setSharedApps(pool);
const config=window.__DISCOVER_CONFIG__;
document.documentElement.dataset.theme=config.theme;
const cells=(${clearStandaloneImages.toString()})(buildBandDemoCells(96,0,pool),${JSON.stringify(emptyImage)});
function Discover(){
 useEffect(()=>{
  const report=()=>parent.postMessage({agui:'scrollState',scrolled:window.scrollY>0,atEnd:window.scrollY+innerHeight>=document.documentElement.scrollHeight-1},'*');
  window.addEventListener('scroll',report,{passive:true});const observer=new ResizeObserver(report);observer.observe(document.documentElement);report();
  return ()=>{window.removeEventListener('scroll',report);observer.disconnect();};
 },[]);
 return <TopicExpandProvider><main style={{paddingBlockStart:config.top,paddingBlockEnd:'calc('+config.bottom+'px + var(--android-h-l1))',minHeight:'100dvh',background:'var(--color-bg-secondary)'}}><BandGrid cells={cells} mode="demo" equalSplit /></main></TopicExpandProvider>;
}
createRoot(document.getElementById('root')).render(<Discover/>);
`);
  await build({
    root: band, configFile: false, publicDir: false,
    resolve: { alias: { '@': path.join(band, 'src') } },
    plugins: [{
      name: 'discover-inline-assets', enforce: 'pre',
      transform(source, id) {
        if (id === path.join(band, 'src/utils/embedBridge.ts')) return source.replace(/(export function notifyTopicOverlay\(open: boolean\) \{)\s*if \(!isEmbedded\(\)\) return;/, '$1');
      },
      load(id) {
        const file = id.split('?')[0];
        if (/\.(png|jpe?g|webp|svg)$/i.test(file) && file.startsWith(band + '/src/assets/')) return 'export default ' + JSON.stringify(inlineAsset(file)) + ';';
      },
    }, react()],
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: { outDir: path.join(tmp, 'bundle'), cssCodeSplit: false, assetsInlineLimit: Infinity,
      lib: { entry: path.join(tmp, 'entry.tsx'), name: 'DiscoverPreview', formats: ['iife'], fileName: () => 'discover.js', cssFileName: 'discover' } },
  });
  const contentJS = fs.readFileSync(path.join(tmp, 'bundle/discover.js'), 'utf8');
  const contentCSS = withoutFontFiles(fs.readFileSync(path.join(tmp, 'bundle/discover.css'), 'utf8'));
  const shellCSS = withoutFontFiles(fs.readFileSync(path.join(root, 'generated/device-preview/device-preview.css'), 'utf8'))
    .replace(/@import[^\n]+/g, '')
    .replace(/url\((['"]?)(.*?)\1\)/g, (whole, quote, url) => url.startsWith('data:') || url.startsWith('#') ? whole : 'url("' + siteAsset(url) + '")')
    + '\n' + fs.readFileSync(path.join(root, 'src/device-preview-page.css'), 'utf8');
  const shells = Object.fromEntries(FRAMES.map(frame => {
    const html = fs.readFileSync(path.join(root, 'generated/device-preview/explore--' + frame.id + '.html'), 'utf8');
    return [frame.id, html.match(/<body>([\s\S]*?)<\/body>/)[1]
      .replaceAll(/\/icons\/figma\/[^&"\s)]+\.svg/g, url => siteAsset(url))
      .replace('<div class="dp-content" data-embed="true"></div>', '<div class="dp-content" data-embed="true"><iframe class="dp-embed" title="探索频道内容"></iframe></div>')];
  }));
  const frames = FRAMES.map(frame => ({ ...frame, bezel: DEVICE_CHROME.bezel, radius: DEVICE_CHROME.radius[frame.kind] }));
  const runtime = '(' + previewRuntime.toString() + ')(' + [frames, shells, shellCSS, contentCSS, contentJS, shellRuntime.toString()].map(json).join(',') + ');';
  new vm.Script(runtime); new vm.Script(contentJS);
  if (/\bimport\s*\(|import\.meta|\bfetch\s*\(/.test(contentJS)) throw new Error('Dynamic resource loading remains');
  for (const css of [shellCSS, contentCSS]) for (const match of css.matchAll(/url\((['"]?)(.*?)\1\)/g)) if (!match[2].startsWith('data:') && !match[2].startsWith('#')) throw new Error('External CSS asset: ' + match[2]);
  const html = `<!doctype html><html lang="zh-CN" data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>探索频道 · 离线预览</title><style>${shellCSS}</style><style>
html,body{margin:0;height:100%;background:var(--color-ui-basic-bg-base-1);color:var(--color-ui-basic-text-1);font-family:var(--font-system)}
.dpv-page{padding:var(--android-size-16);box-sizing:border-box}
#boards{display:flex;justify-content:center;align-items:center;padding:var(--android-size-16);overflow:hidden;box-sizing:border-box}
.dpv-device{flex:none}.dpv-viewport{position:relative}
iframe{display:block;border:0;max-width:none;background:var(--color-ui-basic-bg-base-1);transform-origin:top left}
</style></head><body><div class="dpv-page"><div class="dpv-toolbar"><div class="dpv-switch" role="tablist" aria-label="设备尺寸">${FRAMES.map(frame => '<button class="dpv-switch-item" type="button" role="tab" data-frame="' + frame.id + '">' + frame.label + '</button>').join('')}</div><div class="dpv-switch" role="tablist" aria-label="深浅模式"><button class="dpv-switch-item" type="button" role="tab" data-mode="light">浅色</button><button class="dpv-switch-item" type="button" role="tab" data-mode="dark">深色</button></div></div><main id="boards" class="dpv-stage"></main></div><script>${runtime}</script></body></html>`;
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'index.html'), html);
  // Only remove artifacts produced by the previous version of this exporter.
  for (const name of ['demo', 'tokens', 'README.md', 'MANIFEST.json', 'VALIDATION.json', '.DS_Store', ...FRAMES.flatMap(frame => ['light', 'dark'].map(theme => frame.id + '-' + theme + '.html'))]) fs.rmSync(path.join(out, name), { recursive: true, force: true });
  console.log('已生成单文件离线预览：' + path.join(out, 'index.html') + '（' + (Buffer.byteLength(html) / 1024 / 1024).toFixed(1) + ' MB）');
  console.log('图片：' + (originalImageBytes / 1024 / 1024).toFixed(1) + ' → ' + (compressedImageBytes / 1024 / 1024).toFixed(1) + ' MB；原始素材未改动。');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
