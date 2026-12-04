import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ShellPadTitleBar, ShellTitleBar } from "../../src/shell-components.jsx";
import { MOTION, SEARCH_FLOAT } from "../../src/layout-rules.js";
import "./demo.css";

const tabs = ["探索", "精选", "排行", "分类"];
const motion = {
  "--dp-motion-exit": MOTION.exit.duration + "ms",
  "--dp-ease-exit": MOTION.exit.easing,
  "--dp-search-float-width": SEARCH_FLOAT.width + "px",
  "--dp-search-float-inset": SEARCH_FLOAT.inset + "px",
};

function Example({ mine, selected }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [query, setQuery] = useState("");
  const closeTimer = useRef(null);
  const name = mine ? "我的 · 搜索按钮" : "频道页 · 搜索框";

  function finish() {
    closeTimer.current = null;
    setClosing(false);
    setOpen(false);
    setQuery("");
  }

  function close() {
    if (closeTimer.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    setClosing(true);
    closeTimer.current = setTimeout(finish, MOTION.exit.duration);
  }

  return <article hidden={!selected}>
    <h2>{name}</h2>
    <div className="demo-board dp-screen-stack" data-closing={closing || undefined} style={motion}>
      {open ? <div className="dp-search-panel">
        <div className="dp-frame">
          <ShellTitleBar kind="pad" searchFlow searchActive query={query}
            searchTabs={mine ? undefined : { items: tabs, active: 0 }}
            onSearchChange={setQuery} onClear={() => setQuery("")} onBack={close} />
          <section className="dp-content" aria-label="搜索浮窗">
            <strong>{query ? "搜索联想" : "热搜精选"}</strong>
            <p>{query || "输入关键词，随后点击右侧关闭观察收起动效。"}</p>
          </section>
        </div>
      </div> : mine
        ? <ShellTitleBar kind="pad" variant="actions" icons={["search", "settings"]} onSearch={() => setOpen(true)} />
        : <ShellPadTitleBar items={tabs} onSearch={() => setOpen(true)} />}
    </div>
    <output>{closing ? "正在收起" : open ? "浮窗已打开" : "来源页"}</output>
  </article>;
}

function Demo() {
  const [scene, setScene] = useState("all");
  const [theme, setTheme] = useState("light");
  return <main data-theme={theme}>
    <header>
      <label>场景 <select aria-label="场景" value={scene} onChange={event => setScene(event.target.value)}>
        <option value="all">平铺两个入口</option><option value="channel">频道页</option><option value="mine">我的</option>
      </select></label>
      <label>模式 <select aria-label="模式" value={theme} onChange={event => setTheme(event.target.value)}>
        <option value="light">浅色</option><option value="dark">深色</option>
      </select></label>
    </header>
    <Example selected={scene !== "mine"} />
    <Example mine selected={scene !== "channel"} />
  </main>;
}

createRoot(document.getElementById("demo")).render(<Demo />);
