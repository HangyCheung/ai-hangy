import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ButtonSpecimen, ListIteText, SectionTitleBar } from "./main.jsx";
import { ShellHomeIndicator } from "./shell-components.jsx";

import { useExitTransition } from "./use-exit-transition.js";

const MODE_STORAGE = "lenovo-preview-app-mode";

/* 复用现有卸载确认模板的 Phone 覆层 / Pad Alert 容器与已登记的 Button。 */
function PrivacyConfirmation({ copy, kind, host, onCancel, onConfirm, recommendedAction }) {
  const surface = useRef(null);
  const { closing, close } = useExitTransition((action) => {
    if (action === "confirm") onConfirm();
    else onCancel();
  });
  const otherAction = recommendedAction === "confirm" ? "cancel" : "confirm";
  const buttonOrder = kind === "pad" ? [otherAction, recommendedAction] : [recommendedAction, otherAction];
  useEffect(() => {
    const previous = document.activeElement;
    const background = [...host.children].filter((node) => !node.contains(surface.current));
    const wasInert = background.map((node) => node.inert);
    background.forEach((node) => { node.inert = true; });
    const buttons = [...surface.current.querySelectorAll("button")];
    surface.current.querySelector('.appearance-green').focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") { event.preventDefault(); close("cancel"); }
      if (event.key !== "Tab") return;
      const next = buttons.indexOf(document.activeElement) + (event.shiftKey ? -1 : 1);
      event.preventDefault();
      buttons[(next + buttons.length) % buttons.length].focus({ preventScroll: true });
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      background.forEach((node, index) => { node.inert = wasInert[index]; });
      previous?.focus?.({ preventScroll: true });
    };
  }, [host, close]);
  return createPortal(
    <div className={"dp-uninstall-modal-backdrop dp-privacy-confirm is-" + kind} data-closing={closing ? "true" : "false"} onClick={() => close("cancel")}>
      <div className="dp-uninstall-modal-card" ref={surface} role="alertdialog" aria-modal="true" aria-labelledby="privacy-confirm-title" aria-describedby="privacy-confirm-copy" onClick={(event) => event.stopPropagation()}>
        <div className="dp-uninstall-modal-header system-scrollbar">
          <h2 className="dp-uninstall-modal-title" id="privacy-confirm-title">{copy.title}</h2>
          <p className="dp-uninstall-modal-desc" id="privacy-confirm-copy">{copy.copy}</p>
        </div>
        <div className="dp-uninstall-modal-actions">
          <div className="dp-uninstall-modal-buttons">
            {buttonOrder.map((action) => (
              <ButtonSpecimen key={action} label={copy[action]} appearance={action === recommendedAction ? "green" : "default"} size="L" onInspect={() => close(action)} />
            ))}
          </div>
        </div>
        {kind === "phone" && <ShellHomeIndicator />}
      </div>
    </div>, host,
  );
}

export function PrivacyModes({ band, kind = "phone", previewAction, onPreviewClose }) {
  const root = useRef(null);
  const [mode, setMode] = useState(() => {
    if (typeof window === "undefined") return "full";
    try { return window.localStorage.getItem(MODE_STORAGE) === "basic" ? "basic" : "full"; }
    catch { return "full"; }
  });
  const [localPending, setPending] = useState(null);
  const pending = previewAction || localPending;
  const [previewHost, setPreviewHost] = useState(null);
  useEffect(() => {
    if (previewAction) setPreviewHost(root.current.closest(".dp-frame"));
  }, [previewAction]);
  const host = previewAction ? previewHost : pending ? root.current.closest(".dp-frame") : null;
  const confirm = () => {
    if (previewAction) return onPreviewClose();
    if (pending === "withdraw") {
      try { window.localStorage.removeItem(MODE_STORAGE); } catch { /* 不阻止退出预览。 */ }
      window.location.hash = "introduction";
      return;
    }
    setMode(pending);
    try { window.localStorage.setItem(MODE_STORAGE, pending); } catch { /* 当前会话仍保留选择。 */ }
    setPending(null);
  };
  return (
    <section className="dp-band dp-privacy-modes" data-band="privacyModes" ref={root}>
      <SectionTitleBar title={band.title} size="small" disclosure="none" />
      <div className="dp-list-text dp-settings-list" role="radiogroup" aria-label={band.title} onKeyDown={(event) => {
        if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const choices = [...event.currentTarget.querySelectorAll('[role="radio"]')];
        const step = ["ArrowUp", "ArrowLeft"].includes(event.key) ? -1 : 1;
        const next = (choices.indexOf(document.activeElement) + step + choices.length) % choices.length;
        choices[next].focus({ preventScroll: true });
        if (mode !== band.entries[next].id) setPending(band.entries[next].id);
      }}>
        {band.entries.map((entry) => (
          <div className="dp-privacy-mode" data-selected={mode === entry.id} key={entry.id}>
            <ListIteText title={entry.title} description={entry.description} size="M" withIcon={false} dualText selection={mode === entry.id} trailing="text" trailingLabel={
              <button className={"dp-checkbox" + (mode === entry.id ? " is-checked" : "")} type="button" tabIndex={-1} aria-label={mode === entry.id ? "已选中" : "未选中"} onClick={(event) => {
                event.stopPropagation();
                if (mode !== entry.id) setPending(entry.id);
              }}>
                <span className="dp-checkbox-box">
                  {mode === entry.id && <span className="dp-checkbox-check" aria-hidden="true" />}
                </span>
              </button>
            } onInspect={() => { if (mode !== entry.id) setPending(entry.id); }} />
          </div>
        ))}
      </div>
      <div className="dp-list-text dp-settings-list dp-privacy-withdraw">
        <ListIteText title={band.action} size="M" withIcon={false} dualText={false} onInspect={() => setPending("withdraw")} />
      </div>
      {pending && host && <PrivacyConfirmation copy={band.detail[pending]} kind={kind} host={host} recommendedAction={pending === "full" ? "confirm" : "cancel"} onCancel={previewAction ? onPreviewClose : () => setPending(null)} onConfirm={confirm} />}
    </section>
  );
}
