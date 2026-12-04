/* 静态资源路径：站点可能部署在子目录（妙搭 /app/<id>/），
   因此 public 下的绝对路径必须按部署根解析，不能直接写域名根。

   锚点取入口模块脚本（<script type="module" src=…>）所在目录，而不是 document.baseURI：
   入口文档可能停在某个深层地址（历史链接、交付包 demo 路径被 SPA 回退成站点首页），
   这时 baseURI 指向那层不存在的目录，public 资源与真机预览数据全部解析到空目录。
   开发环境下入口脚本是绝对地址 /src/main.jsx，生产环境是相对入口的 ./assets/index-*.js，
   两种情况下把文件名去掉就是部署根。找不到脚本时退回原来的 document.baseURI。 */
const APP_ROOT = (() => {
  if (typeof document === "undefined") return null;
  /* 只认应用入口：dev 是 /src/main.jsx，构建后是 ./assets/index-*.js。
     开发环境 Vite 还会注入 /@vite/client 等脚本，不能拿它们当锚点。 */
  const entry = [...document.querySelectorAll('script[type="module"][src]')]
    .find((node) => {
      try {
        const { pathname } = new URL(node.getAttribute("src"), document.baseURI);
        return /(^|\/)(src\/main|assets\/index-[^/]+)\.jsx?$/.test(pathname);
      } catch {
        return false;
      }
    });
  if (!entry) return null;
  try {
    const script = new URL(entry.getAttribute("src"), document.baseURI);
    const segments = script.pathname.split("/");
    /* dev 入口是 <root>/src/main.jsx，构建入口是 <root>/assets/index-*.js：
       取这两段之前的路径就是部署根。子目录部署（/app/<id>/）同样成立。 */
    const cut = Math.max(segments.lastIndexOf("src"), segments.lastIndexOf("assets"));
    if (cut > 0) {
      return new URL(segments.slice(0, cut).join("/") + "/", script.origin);
    }
    return new URL("./", script);
  } catch {
    return null;
  }
})();

export const assetUrl = (path) => {
  const relativePath = String(path || "").replace(/^\/+/, "");
  if (APP_ROOT) {
    return new URL(relativePath, APP_ROOT).toString();
  }
  if (typeof document === "undefined") return "/" + relativePath;
  return new URL(relativePath, document.baseURI).toString();
};
