// 「我的」卡片与对应列表共用的展示规则；容量输入统一为 MB。
export const profileAccount = "hangyu@example.com";

export const maskAccount = (account) => {
  const at = account.lastIndexOf("@");
  if (at === -1) return `${account.slice(0, 3)}****${account.slice(-4)}`;

  const local = Array.from(account.slice(0, at));
  const hidden = Math.min(6, local.length <= 2 ? 1 : local.length - 2);
  const left = Math.ceil((local.length - hidden) / 2);
  return local.slice(0, left).join("") + "*".repeat(hidden) + local.slice(left + hidden).join("") + account.slice(at);
};

export const updateDisplayCount = (items) => Math.min(items.length, 99);

/* 批量更新下载量：优先取数据源给出的本次下载字节数；省流量更新时这里就是
   差分包大小。样例没有下发时，按整包 10% 模拟差分包并限制在 2–30MB；
   系统应用样例没有包体，用按应用稳定的 8–20MB 样例。 */
const UPDATE_DIFF_RATIO = 0.1;
const UPDATE_DIFF_MIN_MB = 2;
const UPDATE_DIFF_MAX_MB = 30;

const explicitUpdateDownloadBytes = (app) => [
  app?.updateDownloadBytes,
  app?.updateDiffSizeBytes,
  app?.diffSizeBytes,
  app?.diffBytes,
  app?.patchSizeBytes,
  app?.updateSizeBytes,
].map(Number).find((value) => Number.isFinite(value) && value > 0);

export function updateDownloadMb(app, index = 0) {
  const explicitBytes = explicitUpdateDownloadBytes(app);
  if (explicitBytes) return explicitBytes / (1024 * 1024);
  const fullMb = Number(app?.sizeBytes) / (1024 * 1024);
  if (Number.isFinite(fullMb) && fullMb > 0) {
    return Math.min(
      UPDATE_DIFF_MAX_MB,
      Math.max(UPDATE_DIFF_MIN_MB, Math.round(fullMb * UPDATE_DIFF_RATIO)),
    );
  }
  const seed = [...String(app?.appId || app?.name || index)]
    .reduce((sum, char) => sum + char.codePointAt(0), 0);
  return 8 + (seed % 13);
}

export const updateBatchDownloadMb = (apps = []) => Math.round(
  apps.reduce((sum, app, index) => sum + updateDownloadMb(app, index), 0),
);

export const formatCleanupSize = (mb) => mb < 1024
  ? `${Math.floor(mb)} MB`
  : `${(mb / 1024).toFixed(2)} GB`;

export const unusedAppCandidates = (apps) => apps.slice(3, 6).map((app, index) => ({
  ...app,
  __sizeMb: [256, 312, 190][index],
  __customSize: `${[256, 312, 190][index]}M`,
  __customDays: `${[45, 68, 92][index]}天前`,
}));

export const cleanupSummary = (items) => ({
  count: items.length,
  size: formatCleanupSize(items.reduce((sum, app) => sum + app.__sizeMb, 0)),
});

export const deviceStorage = { usedGb: 56.5, totalGb: 256 };
export const isLowStorage = ({ usedGb, totalGb }) => usedGb > totalGb * 0.8;

// 官方 Google 应用作为 Android 系统预装应用预览样例，不代表宿主设备安装清单。
export const systemUpdateSamples = [
  {
    "appId": "535886823",
    "bundleId": "com.google.chrome.ios",
    "name": "Chrome",
    "iconUrl": "/device-preview/system-updates/535886823.png",
    "description": "浏览网页，安全快速上网",
    "updateGroup": "system"
  },
  {
    "appId": "422689480",
    "bundleId": "com.google.Gmail",
    "name": "Gmail",
    "iconUrl": "/device-preview/system-updates/422689480.png",
    "description": "收发邮件，管理收件箱",
    "updateGroup": "system"
  },
  {
    "appId": "585027354",
    "bundleId": "com.google.Maps",
    "name": "Google 地图",
    "iconUrl": "/device-preview/system-updates/585027354.png",
    "description": "地图导航与路线规划",
    "updateGroup": "system"
  },
  {
    "appId": "507874739",
    "bundleId": "com.google.Drive",
    "name": "Google 云端硬盘",
    "iconUrl": "/device-preview/system-updates/507874739.png",
    "description": "保存文件并跨设备同步",
    "updateGroup": "system"
  },
  {
    "appId": "962194608",
    "bundleId": "com.google.photos",
    "name": "Google 相册",
    "iconUrl": "/device-preview/system-updates/962194608.png",
    "description": "备份照片，整理精彩回忆",
    "updateGroup": "system"
  },
  {
    "appId": "909319292",
    "bundleId": "com.google.calendar",
    "name": "Google 日历",
    "iconUrl": "/device-preview/system-updates/909319292.png",
    "description": "管理日程与活动提醒",
    "updateGroup": "system"
  },
  {
    "appId": "414706506",
    "bundleId": "com.google.Translate",
    "name": "Google 翻译",
    "iconUrl": "/device-preview/system-updates/414706506.png",
    "description": "翻译文字，轻松跨语言交流",
    "updateGroup": "system"
  },
  {
    "appId": "1029207872",
    "bundleId": "com.google.Keep",
    "name": "Google Keep",
    "iconUrl": "/device-preview/system-updates/1029207872.png",
    "description": "随时记录灵感与待办",
    "updateGroup": "system"
  }
];

export const updatePreviewLimit = (columns, groupCount) => (columns === 3 ? 6 : columns === 2 ? 12 : 4) / (groupCount > 1 ? 2 : 1);

// 更新忽略以应用和目标版本共同识别；没有版本的旧偏好不能延续为永久忽略。
export const updateIdentity = (app) => String(app.appId || app.bundleId || app.packageName || app.name || app.id);
export const sameUpdateVersion = (a, b) => Boolean(a.updateVersion && b.updateVersion)
  && updateIdentity(a) === updateIdentity(b) && String(a.updateVersion) === String(b.updateVersion);
export const reconcileIgnoredUpdates = (ignored, candidates) => ignored.filter((app, index) =>
  app.updateVersion && ignored.findIndex((other) => sameUpdateVersion(app, other)) === index
  && !candidates.some((candidate) => updateIdentity(candidate) === updateIdentity(app) && !sameUpdateVersion(candidate, app)));
