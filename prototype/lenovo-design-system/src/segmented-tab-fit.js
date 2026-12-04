// Keep the indicator aligned even when the whole preview is scaled by its host.
export function observeSegmentedTabFit(track) {
  const buttons = track.querySelectorAll(".tabs-demo-item");
  const measure = () => {
    const active = track.querySelector(".tabs-demo-item.active");
    const bounds = track.getBoundingClientRect();
    const scale = bounds.width / track.offsetWidth;
    if (!active || !scale) return;
    const box = active.getBoundingClientRect();
    track.style.setProperty("--tabs-segmented-active-left", ((box.left - bounds.left) / scale) + "px");
    track.style.setProperty("--tabs-segmented-active-width", (box.width / scale) + "px");
  };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(track);
  buttons.forEach((button) => observer.observe(button));
  return () => observer.disconnect();
}
