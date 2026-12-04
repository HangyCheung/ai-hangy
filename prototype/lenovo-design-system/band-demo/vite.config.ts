import path from 'path';
import { fileURLToPath } from 'url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/* 探索频道嵌入页（原 agui 应用），已并入本站仓库的 band-demo/。
   产物直接写进宿主 public/band-demo：dev 由 publicDir 原样提供，
   构建时随 public 一起拷进 dist/band-demo，再由 scripts/fix-band-demo-entry.mjs 补前缀。 */
const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    /* 输出目录在 root 之外，必须显式声明清空，否则 Vite 不会清理上一次的旧分包 */
    outDir: path.resolve(rootDir, '../public/band-demo'),
    /* 监听构建（dev）时不清空：dev server 与依赖扫描可能正在读 index.html，
       清空会造成一瞬间的 404 / ENOENT；旧哈希分包留在目录里，dev 下无妨。 */
    emptyOutDir: !process.env.BAND_DEMO_WATCH,
  },
  server: {
    port: 5174,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(rootDir, './src'),
      '@tokens': path.resolve(rootDir, './src/tokens/index.ts'),
      '@hooks': path.resolve(rootDir, './src/hooks'),
      '@components': path.resolve(rootDir, './src/components'),
      '@pages': path.resolve(rootDir, './src/pages'),
      '@utils': path.resolve(rootDir, './src/utils'),
    },
  },
});
