import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  /* 每次构建给嵌入页一个唯一版本号：band-demo 入口与资源文件名固定不变，
     浏览器 / CDN 可能继续用上一次发布的旧入口（旧入口指向已删除的分包会白屏）。
     在 iframe 地址和入口资源上带版本，发布一次就是一条新的缓存键。 */
  define: { __BUILD_STAMP__: JSON.stringify(Date.now().toString(36)) },
  /* 妙搭静态托管只给入口资源下发 CDN 签名；React.lazy 的相对分包请求拿不到签名会 403。
     单入口站点把动态分包内联进主包，避免线上真机预览因懒加载失败而空白。 */
  build: { rollupOptions: { output: { inlineDynamicImports: true } } },
  server: { host: "0.0.0.0", port: 4173, strictPort: true },
  publicDir: "public"
});
