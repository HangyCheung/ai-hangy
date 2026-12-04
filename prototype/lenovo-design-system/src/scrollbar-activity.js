import { useEffect } from "react";

const IDLE_DELAY = 1000;
const SCROLLERS = ".system-scrollbar, .dp-write-review-textarea-wrap > textarea";

/* System 滑块统一用覆盖层绘制，透明度动效不依赖浏览器原生滚动条。 */
export function useScrollbarActivity(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const records = new Map();
    const hosts = new Map();
    const measure = (record) => {
      const { node, host, track, thumb } = record;
      const box = node.getBoundingClientRect();
      const parent = host.getBoundingClientRect();
      const scale = parent.width / host.offsetWidth || 1;
      const style = getComputedStyle(node);
      record.range = Math.max(0, node.scrollHeight - node.clientHeight);
      record.ratio = node.scrollHeight ? Math.min(1, node.clientHeight / node.scrollHeight) : 1;
      record.overflow = record.range > 0 && ["auto", "scroll"].includes(style.overflowY);
      track.hidden = !record.overflow;
      track.style.setProperty("--system-scrollbar-right-edge", (box.right - parent.left) / scale - host.clientLeft + host.scrollLeft + "px");
      track.style.setProperty("--system-scrollbar-area-top", (box.top - parent.top) / scale - host.clientTop + host.scrollTop + "px");
      track.style.setProperty("--system-scrollbar-area-height", node.clientHeight + "px");
      thumb.style.height = record.ratio * 100 + "%";
      thumb.style.top = Math.max(0, Math.min(1, record.range ? node.scrollTop / record.range : 0)) * (1 - record.ratio) * 100 + "%";
      if (!record.overflow) {
        clearTimeout(record.timer);
        track.removeAttribute("data-scrollbar-active");
      }
    };
    const measureAll = () => records.forEach(measure);
    const hideLater = (record) => {
      clearTimeout(record.timer);
      if (!record.pointers.size) record.timer = setTimeout(() => {
        record.track.removeAttribute("data-scrollbar-active");
      }, IDLE_DELAY);
    };
    const show = (record, event) => {
      measure(record);
      if (!record.overflow) return;
      record.track.setAttribute("data-scrollbar-active", "");
      if (event.type === "pointerdown") record.pointers.add(event.pointerId);
      hideLater(record);
    };
    const dispose = (record) => {
      clearTimeout(record.timer);
      resize.unobserve(record.node);
      record.track.remove();
      records.delete(record.node);
    };
    const resize = new ResizeObserver(measureAll);
    const scan = () => {
      for (const record of records.values()) {
        if (!root.contains(record.node) && record.node !== root) dispose(record);
      }
      const nodes = [...root.querySelectorAll(SCROLLERS)];
      if (root.matches(SCROLLERS)) nodes.push(root);
      for (const node of nodes) {
        if (records.has(node)) continue;
        const host = node.parentElement;
        if (getComputedStyle(host).position === "static") {
          if (!hosts.has(host)) hosts.set(host, host.style.position);
          host.style.position = "relative";
        }
        const track = document.createElement("div");
        track.className = "system-demo-scrollbar-track system-scrollbar-overlay";
        track.setAttribute("aria-hidden", "true");
        const thumb = document.createElement("i");
        track.append(thumb);
        host.append(track);
        const record = { node, host, track, thumb, timer: null, pointers: new Set(), dragOffset: null };
        records.set(node, record);
        const move = (event) => {
          const box = track.getBoundingClientRect();
          const travel = box.height * (1 - record.ratio);
          if (travel > 0) node.scrollTop = Math.max(0, Math.min(1, (event.clientY - box.top - record.dragOffset) / travel)) * record.range;
          measure(record);
        };
        track.addEventListener("pointerdown", (event) => {
          event.preventDefault();
          show(record, event);
          const box = thumb.getBoundingClientRect();
          record.dragOffset = event.target === thumb ? event.clientY - box.top : box.height / 2;
          track.setPointerCapture(event.pointerId);
          move(event);
        });
        track.addEventListener("pointermove", (event) => {
          if (record.dragOffset !== null) move(event);
        });
        resize.observe(node);
        resize.observe(host);
        measure(record);
      }
    };
    const activate = (event) => {
      if (event.target.closest?.(".system-scrollbar-overlay")) return;
      const node = event.target.closest?.(SCROLLERS);
      const record = records.get(node);
      if (record) show(record, event);
      if (event.type === "scroll") measureAll();
    };
    const release = (event) => {
      for (const record of records.values()) {
        if (record.pointers.delete(event.pointerId)) {
          record.dragOffset = null;
          hideLater(record);
        }
      }
    };
    scan();
    const mutation = new MutationObserver(() => { scan(); measureAll(); });
    mutation.observe(root, { childList: true, subtree: true, characterData: true });
    for (const type of ["scroll", "wheel", "input", "pointerdown"]) root.addEventListener(type, activate, { capture: true, passive: true });
    document.addEventListener("pointerup", release, true);
    document.addEventListener("pointercancel", release, true);
    window.addEventListener("resize", measureAll);
    return () => {
      mutation.disconnect();
      resize.disconnect();
      for (const type of ["scroll", "wheel", "input", "pointerdown"]) root.removeEventListener(type, activate, true);
      document.removeEventListener("pointerup", release, true);
      document.removeEventListener("pointercancel", release, true);
      window.removeEventListener("resize", measureAll);
      records.forEach(dispose);
      for (const [host, position] of hosts) host.style.position = position;
    };
  }, [rootRef]);
}
