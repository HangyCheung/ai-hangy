// Isolated DOM runtime test, not a browser or Android visual acceptance test.
// npm install --prefix /tmp/lenovo-demo-smoke jsdom --no-audit --no-fund
// DELIVERY_JSDOM_PATH=/tmp/lenovo-demo-smoke/node_modules/jsdom node scripts/tests/delivery-demo-smoke.mjs <package-root>
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { JSDOM, VirtualConsole } = createRequire(import.meta.url)(process.env.DELIVERY_JSDOM_PATH || 'jsdom');
const root = path.resolve(process.argv[2]);
const results = [];
for (const file of ['index.html', 'phone.html', 'pad-portrait.html', 'pad-landscape.html']) {
  const html = fs.readFileSync(path.join(root, 'demo', file), 'utf8');
  const errors = [];
  const console = new VirtualConsole();
  console.on('jsdomError', error => errors.push(error.message));
  console.on('error', error => errors.push(String(error)));
  const dom = new JSDOM(html, { url: 'https://offline-demo.invalid/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: console });
  const w = dom.window;
  w.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  w.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  w.IntersectionObserver = class { observe() {} disconnect() {} };
  w.HTMLElement.prototype.scrollTo = function () {};
  w.addEventListener('error', event => { errors.push(event.error?.stack || event.message); event.preventDefault(); });
  const settle = () => new Promise(resolve => setTimeout(resolve, 100));
  const select = async (label, value) => {
    const node = w.document.querySelector(`select[aria-label="${label}"]`);
    assert.ok(node, label); node.value = value; node.dispatchEvent(new w.Event('change', { bubbles: true })); await settle();
  };
  try {
    w.eval(html.match(/<script>([\s\S]*)<\/script>/)[1]);
    await settle();
    const boards = file === 'index.html' ? 3 : 1;
    assert.equal(w.document.querySelectorAll('.dp-frame').length, boards, file);
    for (const theme of ['light', 'dark']) {
      await select('模式', theme);
      for (const state of ['default', 'empty', 'cta', 'ignored', 'ignored-empty']) {
        await select('状态', state);
        assert.equal(w.document.querySelectorAll('.dp-frame').length, boards, `${file}/${theme}/${state}`);
        if (state === 'empty') assert.equal(w.document.querySelectorAll('.dp-download-empty-title').length, boards);
        if (state === 'ignored-empty') assert.ok(w.document.body.textContent.includes('暂无已忽略的更新'));
      }
    }
    await select('状态', 'default');
    const click = async text => {
      const node = [...w.document.querySelectorAll('button')].find(node => node.textContent === text);
      assert.ok(node, text); node.click(); await settle();
    };
    await click('全部更新'); await click('暂停更新');
    assert.ok(w.document.body.textContent.includes('继续'));
    assert.deepEqual(errors, [], file);
    results.push({ file, boards, themes: 2, states: 5, batchStartPause: true, runtimeErrors: 0 });
  } finally { w.close(); }
}
const report = { test: 'isolated DOM runtime; no network resources loaded', results, fileProtocolBrowserAcceptance: 'not_run', androidVisualAcceptance: 'not_run' };
fs.writeFileSync(path.join(root, 'docs/DEMO_RUNTIME_SMOKE.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report));
