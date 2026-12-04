import { chromium } from 'playwright';
const b = await chromium.launch({ headless: true, channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://localhost:4173/band-demo/index.html?embed=1&theme=light', { waitUntil: 'networkidle' });
await p.waitForTimeout(1500);
const h = p.locator('h3', { hasText: '校园自我提升' }).first();
await h.scrollIntoViewIfNeeded();
await h.click({ force: true });
await p.waitForTimeout(1600);
const d = await p.evaluate(() => {
  const root = document.querySelector('[data-topic-scheme]');
  const blocks = [...document.querySelectorAll('[data-topic-block]')];
  const imgs = blocks.filter(e=>['singleApp','multiApp'].includes(e.dataset.topicBlock)).flatMap(e=>[...e.querySelectorAll('img')]);
  return {
    scheme: root?.getAttribute('data-topic-scheme') ?? null,
    order: blocks.map(e=>e.dataset.topicBlock),
    iconCount: imgs.length,
    iconBox: imgs[0] ? {w: imgs[0].getBoundingClientRect().width, h: imgs[0].getBoundingClientRect().height, fit: getComputedStyle(imgs[0]).objectFit} : null,
    dialogTop: document.querySelector('[role=dialog]')?.innerText.slice(0,220).replace(/\n/g,' | '),
  };
});
console.log(JSON.stringify(d,null,2));
await p.screenshot({path:'/Users/hangy/Cursor/二期改版/.verify-topic-site-phone.png'});
await b.close();
