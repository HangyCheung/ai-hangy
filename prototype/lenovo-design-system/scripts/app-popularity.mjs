/**
 * 真机预览 / Figma 填充的「大牌应用」排序表。
 *
 * Apple 商店 API 没有下载量字段，这里用两层信号排序：
 *   1. tier：人工维护的认知度分层（1 超级应用 / 2 国民级 / 3 主流知名）；
 *   2. 同层内按 userRatingCount（评分人数，下载量的可用代理）降序。
 * 清单外的应用按评分人数排在后面，因此小应用不会再排到图标区最前面。
 *
 * term 是 Apple 搜索词；命中后按应用名前缀校验，避免别名结果被误当成本尊
 * （例如「饿了么」现在搜出来的是「淘宝闪购」）。改这份表只需增删条目，
 * 排序逻辑全部在 scripts/fetch-app-assets.mjs 里。
 */
export const POPULAR_APPS = [
  /* 1 · 超级应用：几乎每个用户都装过，放最前面。 */
  { tier: 1, term: "微信" },
  { tier: 1, term: "支付宝" },
  { tier: 1, term: "淘宝" },
  { tier: 1, term: "抖音" },
  { tier: 1, term: "京东" },
  { tier: 1, term: "美团" },
  { tier: 1, term: "拼多多" },
  { tier: 1, term: "高德地图" },
  { tier: 1, term: "小红书" },
  { tier: 1, term: "哔哩哔哩" },
  { tier: 1, term: "QQ" },
  { tier: 1, term: "微博" },

  /* 2 · 国民级：长视频、短视频、音乐、工具、办公、出行。 */
  { tier: 2, term: "爱奇艺" },
  { tier: 2, term: "腾讯视频" },
  { tier: 2, term: "优酷" },
  { tier: 2, term: "快手" },
  { tier: 2, term: "剪映" },
  { tier: 2, term: "美图秀秀" },
  { tier: 2, term: "网易云音乐" },
  { tier: 2, term: "QQ音乐" },
  { tier: 2, term: "酷狗音乐" },
  { tier: 2, term: "喜马拉雅" },
  { tier: 2, term: "知乎" },
  { tier: 2, term: "百度" },
  { tier: 2, term: "百度地图" },
  { tier: 2, term: "百度网盘" },
  { tier: 2, term: "夸克" },
  { tier: 2, term: "QQ浏览器" },
  { tier: 2, term: "WPS" },
  { tier: 2, term: "钉钉" },
  { tier: 2, term: "携程旅行" },
  { tier: 2, term: "铁路12306" },
  { tier: 2, term: "滴滴出行" },
  { tier: 2, term: "大众点评" },
  { tier: 2, term: "淘宝闪购" },
  { tier: 2, term: "58同城" },

  /* 3 · 主流知名：新闻、阅读、教育、金融、健康、二手与招聘。 */
  { tier: 3, term: "智联招聘" },
  { tier: 3, term: "今日头条" },
  { tier: 3, term: "腾讯新闻" },
  { tier: 3, term: "网易新闻" },
  { tier: 3, term: "西瓜视频" },
  { tier: 3, term: "芒果TV" },
  { tier: 3, term: "微信读书" },
  { tier: 3, term: "番茄小说" },
  { tier: 3, term: "中国大学MOOC" },
  { tier: 3, term: "作业帮" },
  { tier: 3, term: "猿辅导" },
  { tier: 3, term: "学而思网校" },
  { tier: 3, term: "小猿搜题" },
  { tier: 3, term: "招商银行" },
  { tier: 3, term: "中国工商银行" },
  { tier: 3, term: "中国建设银行" },
  { tier: 3, term: "中国农业银行" },
  { tier: 3, term: "中国银行" },
  { tier: 3, term: "云闪付" },
  { tier: 3, term: "同花顺" },
  { tier: 3, term: "得物" },
  { tier: 3, term: "唯品会" },
  { tier: 3, term: "闲鱼" },
  { tier: 3, term: "Keep" },
];
