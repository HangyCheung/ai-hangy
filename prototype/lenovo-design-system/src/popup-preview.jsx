import React, { useEffect, useRef, useState } from "react";
import { ScrollbarTextarea } from "./scrollbar-textarea.jsx";
import { useScrollbarActivity } from "./scrollbar-activity.js";
import { ButtonSpecimen, ListItemAppSpecimen } from "./main.jsx";
import { ShellHomeIndicator, usePointerPress } from "./shell-components.jsx";
import { assetUrl } from "./asset-url.js";
import { frameById, PAD_UPDATE_POPUP_MAX_HEIGHT_RATIO, PHONE_POPUP_MAX_HEIGHT_RATIO, SEARCH_KEYBOARD, WRITE_REVIEW } from "./layout-rules.js";
import { useExitTransition } from "./use-exit-transition.js";
import "./popup-preview.css";

const UPDATE_NOTES = [
  "新增小游戏频道，即点即玩，常玩游戏一键直达。",
  "优化搜索联想与结果排序，更快找到目标应用。",
  "完善版本与安装包大小展示，安装前可查看本次更新变化，选择合适的更新时机。",
  "优化断点续传，网络中断后保留已有进度，恢复连接即可继续下载，无需从头开始。",
  "完善移动网络下载提示，展示预计流量消耗，支持选择连接 Wi-Fi 后自动下载。",
  "优化应用更新列表，集中展示待更新应用，支持查看各应用的版本信息与更新说明。",
  "改善深色模式与大字体适配，调整部分页面的文字对比度，让长内容阅读更清晰。",
  "修复部分机型切换前后台后下载状态刷新不及时的问题，提升运行稳定性。",
  "优化应用详情截图浏览，横屏切换后保留当前浏览位置，便于继续查看同一张截图。",
  "改进下载列表的批量操作，暂停多个任务后保留各自进度，恢复时按原队列继续。",
  "优化安装失败提示，区分存储空间不足、安装包异常等原因，并提供相应的重试入口。",
  "改进应用榜单加载，网络波动时保留已加载条目，恢复连接后可继续浏览。",
  "优化礼包领取后的状态刷新，返回详情页即可看到领取结果和剩余可领数量。",
  "完善搜索历史管理，支持删除单条记录，清空历史后可直接浏览热搜推荐。",
  "优化平板横竖屏切换时的列表布局，保留当前浏览位置，减少页面重新加载。",
  "修复低存储空间下取消安装后临时文件未及时清理的问题，减少残留文件占用。",
];
const SATISFACTION_OPTIONS = ["不满意", "一般", "非常满意"];
const FEEDBACK_REASONS = ["搜索麻烦", "搜索不到", "目标难找", "界面杂乱", "安装卡顿", "资源太少", "广告太多", "资源老旧"];
const FEEDBACK_LIMIT = 200;
export const SEARCH_FEEDBACK_POPUP = {
  id: "search-feedback",
  label: "搜索反馈",
  node: "6777:180395",
  title: "反馈",
  buttons: [],
  feedbackReasons: ["无此应用", "排序不够靠前", "盗版或虚假应用", "结果不相关", "其他问题"],
  feedbackPlaceholder: "请对要找的应用名称、类型、特点等进行补充",
};

/* 页面模板：仅编排现有 Button / ListItemApp / Checkbox / System，不增加组件变体。 */
export const POPUP_CASES = [
  { id: "notification", label: "开启消息通知", node: "6255:136174", title: "开启消息通知", copy: "第一时间获取应用更新、活动公告、礼品派发与精品推荐等消息，更有超多惊喜等你", buttons: ["以后再说", "去开启"] },
  { id: "update", label: "应用更新·短说明", node: "6255:136156", title: "应用更新", releaseNotes: ["新增小游戏频道，一件直达小游戏畅玩", "搜索性能优化"], buttons: ["立即更新", "取消"] },
  { id: "update-long", label: "应用更新·长说明", node: "6255:136156", title: "应用更新", releaseNotes: UPDATE_NOTES, buttons: ["立即更新", "取消"] },
  { id: "tools", label: "快捷工具上线", node: "6348:210779", title: "全新快捷工具上线啦！", copy: "快速垃圾清理、应用更新、卸载闲置APP省时又省力，轻松释放手机空间", image: "tools", buttons: ["知道了"] },
  { id: "games", label: "小游戏桌面图标", node: "6326:180785", title: "创建小游戏桌面图标", copy: "精彩小游戏玩不停", image: "games", buttons: ["以后再说", "立即添加"] },
  { id: "wallpaper", label: "壁纸中心桌面图标", node: "6339:186282", title: "创建壁纸中心桌面图标", copy: "每日新鲜壁纸等你来选", image: "wallpaper", buttons: ["以后再说", "立即添加"] },
  { id: "themes", label: "主题中心桌面图标", node: "6339:187144", title: "创建主题中心桌面图标", copy: "每日新鲜主题等你来选", image: "themes", buttons: ["以后再说", "立即添加"] },
  { id: "promotion", label: "推广下载提示", node: "6268:173510", title: "下载提示", copy: "即将下载的是由“此处是来源出处”提供的推广应用，是否继续下载？", checkbox: true, buttons: ["取消", "继续下载"] },
  { id: "mobile-data", label: "移动网络下载提示", node: "6290:174041", title: "下载提示", copy: "当前处于移动网络，将消耗17.7MB流量，是否继续下载？", checkbox: true, hint: "可在“设置”中管理是否允许使用流量下载应用", buttons: ["WIFI自动下载", "继续下载"] },
  { id: "gift-claim", label: "礼包领取提示", title: "礼包领取提示", copy: "当前应用安装后，才能领取礼包", buttons: ["返回", "立即安装"] },
  { id: "satisfaction", label: "满意度调研", node: "6405:134202", title: "您对搜索的结果还满意吗", buttons: [] },
  SEARCH_FEEDBACK_POPUP,
  { id: "nps", label: "NPS", node: "6412:142759", title: "您愿意向朋友推荐我们吗？", buttons: [] },
  { id: "delete-download", label: "删除下载", screen: "downloads" },
  { id: "confirm-uninstall", label: "卸载确认", screen: "uninstall" },
  { id: "privacy-basic", label: "切换基础模式", screen: "privacy-modes", privacyAction: "basic" },
  { id: "privacy-full", label: "切换完整模式", screen: "privacy-modes", privacyAction: "full" },
  { id: "privacy-withdraw", label: "撤回隐私授权", screen: "privacy-modes", privacyAction: "withdraw" },
  { id: "update-detail", label: "更新详情", screen: "updates", padOnly: true },
  { id: "view-review", label: "查看评论", screen: "detail-reviews", padOnly: true },
  { id: "write-review", label: "写评论", screen: "detail-reviews" },
];

export function PopupPreview({ popup, kind, frameId, theme = "light", onClose }) {
  const surface = useRef(null);
  /* 关闭统一走「满入快出」：遮罩与卡片先播 exit，再由 hook 回调外层卸载。 */
  const { closing, close } = useExitTransition(onClose);
  /* 关闭浮钮的按压态同样走 pointer 事件：触摸设备上 CSS :active 不可靠。 */
  const { pressed: closePressed, handlers: closePressHandlers } = usePointerPress();
  useScrollbarActivity(surface);
  const directFeedback = Boolean(popup.feedbackReasons);
  const [checked, setChecked] = useState(false);
  const [followUp, setFollowUp] = useState(directFeedback);
  const [reasons, setReasons] = useState([]);
  const [feedback, setFeedback] = useState("");
  const keyboard = followUp ? SEARCH_KEYBOARD[frameId] : null;
  const phoneFeedback = followUp && kind === "phone";
  const survey = directFeedback || popup.id === "satisfaction" || popup.id === "nps";
  const feedbackCount = Array.from(feedback).length;
  const overLimit = feedbackCount > FEEDBACK_LIMIT;
  useEffect(() => {
    const previous = document.activeElement;
    const card = surface.current;
    card.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key !== "Tab") return;
      const buttons = [...card.querySelectorAll('button:not(:disabled), textarea, .popup-preview-release[tabindex="0"]')];
      const current = buttons.indexOf(document.activeElement);
      const next = current < 0 ? (event.shiftKey ? buttons.length - 1 : 0) : current + (event.shiftKey ? -1 : 1);
      event.preventDefault();
      buttons[(next + buttons.length) % buttons.length].focus({ preventScroll: true });
    };
    card.addEventListener("keydown", onKey);
    return () => { card.removeEventListener("keydown", onKey); previous?.focus?.({ preventScroll: true }); };
  }, [close]);
  useEffect(() => {
    if (followUp) surface.current.querySelector("textarea").focus({ preventScroll: true });
  }, [followUp]);
  const image = (name) => assetUrl(`/device-preview/popups/${name}`);
  const actions = popup.buttons.map((label, index) => (
    <ButtonSpecimen key={label} label={label} size="L" appearance={(popup.releaseNotes ? index === 0 : index === popup.buttons.length - 1) ? "green" : "default"} onInspect={() => close(label)} />
  ));
  if (kind === "pad" && popup.releaseNotes && actions.length === 2) actions.reverse();
  const padUpdateFrame = kind === "pad" && popup.releaseNotes ? frameById(frameId) : null;
  return (
    <div className="popup-preview-backdrop" data-kind={kind} data-keyboard={keyboard ? "" : undefined} data-closing={closing ? "true" : "false"} style={{
      "--popup-preview-max-height": kind === "phone" ? PHONE_POPUP_MAX_HEIGHT_RATIO * 100 + "%" : undefined,
      "--popup-preview-pad-update-max-height": padUpdateFrame ? `${Math.min(padUpdateFrame.width, padUpdateFrame.height) * PAD_UPDATE_POPUP_MAX_HEIGHT_RATIO}px` : undefined,
      "--popup-preview-keyboard-height": keyboard ? `${keyboard.height}px` : undefined,
    }} onClick={close}>
      <section className="popup-preview-card system-scrollbar" data-popup={popup.releaseNotes ? "update" : popup.id} data-search-feedback={directFeedback || undefined} data-figma-node={followUp && !directFeedback ? "6412:141847" : popup.node} role="dialog" aria-modal="true" aria-labelledby="popup-preview-title" aria-describedby={popup.copy ? "popup-preview-copy" : undefined} tabIndex={-1} ref={surface} onClick={(event) => event.stopPropagation()}>
        {popup.image && <div className={`popup-preview-art is-${popup.image}`}><img src={image(popup.image === "tools" ? (theme === "dark" ? "tools-inset-dark-provided.png" : "tools-inset-light-3x.png") : popup.image + (theme === "dark" ? "-inset-dark-original-3x.png" : "-inset-3x.png"))} alt="" /></div>}
        <header className={survey ? "popup-preview-survey-header" : "popup-preview-header"}>
          <h2 id="popup-preview-title">{followUp && !directFeedback ? "请指出不足，我来改善" : popup.title}</h2>
          {survey && <button className={"titlebar-demo-floating" + (closePressed ? " is-pressed" : "")} type="button" aria-label="关闭" onClick={() => close()} {...closePressHandlers}>
            <span className="titlebar-demo-icon" style={{ "--icon-url": `url("${assetUrl("/icons/figma/ic_close_outline.svg")}")` }} aria-hidden="true" />
          </button>}
          {popup.copy && <p id="popup-preview-copy">{popup.copy}</p>}
          {popup.releaseNotes && <>
            <div className="popup-preview-app"><ListItemAppSpecimen mode="card" app={{ appName: "应用商店", iconUrl: image("store-0.png"), description: "119M｜新版本7.8.47" }} informational hideDivider /></div>
            <div className="popup-preview-release system-scrollbar" role="region" aria-label="更新说明" tabIndex={kind === "phone" ? 0 : undefined}><p>更新说明：</p><p>{popup.releaseNotes.map((note, index) => <React.Fragment key={note}>{index > 0 && <br />}{index + 1}. {note}</React.Fragment>)}</p></div>
          </>}
        </header>
        {popup.id === "satisfaction" && !followUp && (
          <div className="popup-preview-survey-body popup-preview-survey-faces">
            {SATISFACTION_OPTIONS.map((label, index) => (
              <button key={label} type="button" onClick={() => index < 2 ? setFollowUp(true) : close(label)}>
                <img alt="" src={image(`survey-face-${index}.svg`)} />{label}
              </button>
            ))}
          </div>
        )}
        {followUp && (
          <>
            <div className="popup-preview-survey-body popup-preview-survey-reasons" role="group" aria-label="反馈原因">
              {(popup.feedbackReasons || FEEDBACK_REASONS).map((reason) => {
                const selected = reasons.includes(reason);
                return <button key={reason} className={`tabs-demo-item tabs-demo-chip-s${selected ? " active" : ""}`} type="button" aria-pressed={selected} onClick={() => setReasons((current) => {
                  if (directFeedback) return [reason];
                  return current.includes(reason) ? current.filter((item) => item !== reason) : [...current, reason];
                })}>{reason}</button>;
              })}
            </div>
            <div className="popup-preview-survey-body popup-preview-survey-field" style={kind === "phone" ? { "--dp-write-field-height": `${WRITE_REVIEW.fieldHeight}px` } : undefined}>
              <div className="dp-write-review-field">
                <ScrollbarTextarea aria-label="补充反馈" aria-describedby="popup-feedback-limit" aria-invalid={overLimit} placeholder={popup.feedbackPlaceholder || "您可以把不满意的地方写出来，我们会认真对待并改善"} value={feedback} onChange={(event) => setFeedback(event.target.value)} />
                <div className="dp-write-review-count">
                  <span id="popup-feedback-limit">不超过200字</span>
                  <span className={overLimit ? "is-over-limit" : undefined}>{feedbackCount}/{FEEDBACK_LIMIT}</span>
                </div>
              </div>
            </div>
          </>
        )}
        {popup.id === "nps" && (
          <div className="popup-preview-survey-body popup-preview-survey-nps">
            <div className="popup-preview-survey-scores" role="group" aria-label="推荐意愿评分">
              {Array.from({ length: 11 }, (_, value) => (
                <button key={value} className="tabs-demo-item tabs-demo-chip-s" type="button" aria-label={`${value} 分`} onClick={() => close(value)}>{value}</button>
              ))}
            </div>
            <div className="popup-preview-survey-scale">
              <span><img alt="" src={image("survey-face-3.svg")} />非常不愿意</span>
              <span><img alt="" src={image("survey-face-4.svg")} />非常愿意</span>
            </div>
          </div>
        )}
        {popup.checkbox && <div className="popup-preview-preference">
          <div><button className={"dp-checkbox" + (checked ? " is-checked" : "")} type="button" role="checkbox" aria-checked={checked} aria-label="不再提醒" onClick={() => setChecked(!checked)}><span className="dp-checkbox-box">{checked && <span className="dp-checkbox-check" aria-hidden="true" />}</span></button><span onClick={() => setChecked(!checked)}>不再提醒</span></div>
          {popup.hint && <small>{popup.hint}</small>}
        </div>}
        {(actions.length > 0 || followUp) && <div
          className={phoneFeedback ? "dp-write-review-submit" : "popup-preview-actions"}
          style={phoneFeedback ? { "--dp-write-submit-width": `${WRITE_REVIEW.submitWidth}px` } : undefined}
        >
          {followUp ? <ButtonSpecimen appearance="green" label="提交反馈" size="L" state={overLimit ? "disabled" : "default"} onInspect={() => close("提交反馈")} /> : actions}
          {phoneFeedback && <span className="dp-write-review-indicator" aria-hidden="true" />}
        </div>}
        {kind === "phone" && !keyboard && <ShellHomeIndicator />}
      </section>
      {keyboard && <img className="dp-write-review-keyboard popup-preview-keyboard" src={assetUrl(keyboard.src)} alt="" aria-hidden="true" draggable="false" onClick={(event) => event.stopPropagation()} />}
    </div>
  );
}
