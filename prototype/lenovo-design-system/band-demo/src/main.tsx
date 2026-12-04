import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@/styles/global.css';
import { App } from '@/pages/home/App';

/* 图片失败自动重试一次：CDN 偶发 5xx / 连接被重置时，<img> 不会自己重来，
   用户只能刷新页面。这里给图片补一次带 cache-buster 的重试，失败仍保留原状。 */
if (typeof document !== 'undefined') {
  document.addEventListener(
    'error',
    (event) => {
      const target = event.target as HTMLImageElement | null;
      if (!target || target.tagName !== 'IMG' || target.dataset.retried === '1') return;
      target.dataset.retried = '1';
      try {
        const url = new URL(target.src, location.href);
        url.searchParams.set('retry', '1');
        target.src = url.toString();
      } catch {
        /* 非法地址不重试 */
      }
    },
    true,
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
