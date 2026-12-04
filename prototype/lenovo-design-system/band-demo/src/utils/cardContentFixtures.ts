import type { CardSpan } from '@/tokens';
import type {
  CardData,
  CardImageAsset,
  CardListGroup,
  CardListItem,
  ContentKind,
  TopicDetailContent,
  TopicMultiAppList,
} from '@/types';

import {
  assetRegistry,
  appIconPool as _appIconPool,
  gameIconPool as _gameIconPool,
  miniGameIconPool as _miniGameIconPool,
  wallpaperPool as _wallpaperPool,
  topicHeroPool as _topicHeroPool,
} from './assetRegistry';
import {
  sharedAppLine,
  sharedAppMeta,
  type SharedAppRecord,
} from './sharedAppPool';

export interface CardFixture {
  kind: ContentKind;
  span: CardSpan;
  data: CardData;
}

export interface CardSpecExample {
  fixtureKey: CardFixtureKey;
}

export interface CardSpecRow {
  label: string;
  kind: ContentKind;
  s?: CardSpecExample[];
  m?: CardSpecExample[];
}

const { app, game, glyphs } = assetRegistry.icons;
const { clouds, field, sky, valley, wide } = assetRegistry.wallpapers;
const { gallery } = assetRegistry;
const topicHero = assetRegistry.hero.topicHero;

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickOne<T>(items: readonly T[], seed: number, salt = 0): T {
  const rng = mulberry32((seed ^ salt) >>> 0);
  return items[Math.floor(rng() * items.length)]!;
}

// 直接使用 assetRegistry.ts 自动收集的完整 pool，扔文件即生效
const appIconPool = _appIconPool.length > 0 ? _appIconPool : [app.wechat, app.zhihu, app.pdd];
const gameIconPool = _gameIconPool.length > 0 ? _gameIconPool : [game.wangzhe, game.yuanshen];
const miniGameIconPool = _miniGameIconPool.length > 0 ? _miniGameIconPool : gameIconPool;
const wallpaperPool = _wallpaperPool.length > 0 ? _wallpaperPool : [clouds, field, sky, valley, wide];
// 应用卡背景：优先用专题封面池，没有则回退到壁纸池
const topicHeroPool = _topicHeroPool.length > 0 ? _topicHeroPool : wallpaperPool;
const appBackgroundPool = topicHeroPool;

// 探索频道首张应用卡固定深色封面：首屏文字对比度稳定，不随刷新种子漂移
const exploreFirstAppHero: CardImageAsset =
  appBackgroundPool.find((item) => item.alt === 'Magma Capital Funds') ??
  appBackgroundPool.find((item) => item.alt === 'Sleep  Noodle') ??
  appBackgroundPool[0]!;

function chunkItems<T>(items: T[], size: number): T[][] {
  const groups: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    groups.push(items.slice(index, index + size));
  }
  return groups;
}

function buildRankingGroups(items: CardListItem[]): CardListGroup[] {
  return chunkItems(items, 3).map((group, index) => ({
    id: `group-${index + 1}`,
    items: group,
  }));
}

const appRankingItems: CardListItem[] = [
  {
    id: 'app-rank-1',
    title: '汽车之家',
    subtitle: '买车查价不踩坑',
    iconSrc: pickOne(appIconPool, 1).src,
    iconAlt: pickOne(appIconPool, 1).alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-2',
    title: '拼多多',
    subtitle: '好货限时拼购',
    iconSrc: app.pdd.src,
    iconAlt: app.pdd.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-3',
    title: '陌陌-交友聊天',
    subtitle: '附近的人和兴趣社交',
    iconSrc: app.momo.src,
    iconAlt: app.momo.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-4',
    title: '知乎',
    subtitle: '高质量问答社区',
    iconSrc: app.zhihu.src,
    iconAlt: app.zhihu.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-5',
    title: 'QQ',
    subtitle: '文件传输与聊天',
    iconSrc: app.qq.src,
    iconAlt: app.qq.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-6',
    title: 'INS',
    subtitle: '记录全球灵感生活',
    iconSrc: app.instagram.src,
    iconAlt: app.instagram.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-7',
    title: '微信',
    subtitle: '沟通与支付一体化',
    iconSrc: app.wechat.src,
    iconAlt: app.wechat.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-8',
    title: '微博',
    subtitle: '热点资讯随时追',
    iconSrc: app.weibo.src,
    iconAlt: app.weibo.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-9',
    title: '支付宝',
    subtitle: '支付、理财与服务',
    iconSrc: app.alipay.src,
    iconAlt: app.alipay.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-10',
    title: '美团',
    subtitle: '吃喝玩乐全都有',
    iconSrc: app.meituan.src,
    iconAlt: app.meituan.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-11',
    title: '哔哩哔哩',
    subtitle: '年轻人的视频社区',
    iconSrc: app.bilibili.src,
    iconAlt: app.bilibili.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-12',
    title: '知乎日报',
    subtitle: '精选每日深度阅读',
    iconSrc: app.zhihu.src,
    iconAlt: app.zhihu.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-13',
    title: '小红书',
    subtitle: '生活灵感与好物攻略',
    iconSrc: app.instagram.src,
    iconAlt: app.instagram.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-14',
    title: '酷狗音乐',
    subtitle: '海量曲库随心听',
    iconSrc: app.qq.src,
    iconAlt: app.qq.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-15',
    title: '滴滴出行',
    subtitle: '出门打车更省心',
    iconSrc: app.wechat.src,
    iconAlt: app.wechat.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-16',
    title: '大众点评',
    subtitle: '餐厅与探店口碑榜',
    iconSrc: app.meituan.src,
    iconAlt: app.meituan.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-17',
    title: '闲鱼',
    subtitle: '闲置交易更方便',
    iconSrc: app.weibo.src,
    iconAlt: app.weibo.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
  {
    id: 'app-rank-18',
    title: '网易云音乐',
    subtitle: '高品质歌单和评论',
    iconSrc: app.qq.src,
    iconAlt: app.qq.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  },
];

const miniGameRankingItems: CardListItem[] = [
  {
    id: 'game-rank-1',
    title: '塔防攻略',
    subtitle: '不是，到底谁还不会过图',
    iconSrc: game.miniWorld.src,
    iconAlt: game.miniWorld.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-2',
    title: '街机快冲',
    subtitle: '机械冲刺，爽感拉满',
    iconSrc: game.eggParty.src,
    iconAlt: game.eggParty.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-3',
    title: '2048烧脑游戏',
    subtitle: '通关率仅有百分之三',
    iconSrc: game.wangzhe.src,
    iconAlt: game.wangzhe.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-4',
    title: '疯狂像素城',
    subtitle: '3D 节奏闯关不停手',
    iconSrc: game.templeRun.src,
    iconAlt: game.templeRun.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-5',
    title: '小人快跑2',
    subtitle: '是高手就来挑战极限',
    iconSrc: game.yuanshen.src,
    iconAlt: game.yuanshen.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-6',
    title: '地下城冒险',
    subtitle: '经典回合与探索',
    iconSrc: game.jinchan.src,
    iconAlt: game.jinchan.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-7',
    title: '宠物消除乐',
    subtitle: '轻松三消解压时刻',
    iconSrc: game.eggParty.src,
    iconAlt: game.eggParty.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-8',
    title: '糖果连连看',
    subtitle: '一分钟一局停不下来',
    iconSrc: game.wangzhe.src,
    iconAlt: game.wangzhe.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-9',
    title: '地铁竞速',
    subtitle: '经典冲刺玩法升级',
    iconSrc: game.templeRun.src,
    iconAlt: game.templeRun.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-10',
    title: '荒野弹射',
    subtitle: '爽快物理对战',
    iconSrc: game.miniWorld.src,
    iconAlt: game.miniWorld.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-11',
    title: '勇者切水果',
    subtitle: '轻点即爽快连击',
    iconSrc: game.yuanshen.src,
    iconAlt: game.yuanshen.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-12',
    title: '迷你碰碰车',
    subtitle: '好友对战更有趣',
    iconSrc: game.eggParty.src,
    iconAlt: game.eggParty.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-13',
    title: '跑酷学院',
    subtitle: '失误一次就要重来',
    iconSrc: game.templeRun.src,
    iconAlt: game.templeRun.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-14',
    title: '喵喵弹球',
    subtitle: '休闲闯关超上头',
    iconSrc: game.wangzhe.src,
    iconAlt: game.wangzhe.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-15',
    title: '地下迷宫',
    subtitle: '探索机关和宝箱',
    iconSrc: game.jinchan.src,
    iconAlt: game.jinchan.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-16',
    title: '乱斗擂台',
    subtitle: '多人欢乐竞技',
    iconSrc: game.eggParty.src,
    iconAlt: game.eggParty.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-17',
    title: '像素保卫战',
    subtitle: '塔防阵容全靠搭配',
    iconSrc: game.miniWorld.src,
    iconAlt: game.miniWorld.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
  {
    id: 'game-rank-18',
    title: '海岛经营',
    subtitle: '轻经营也能很上头',
    iconSrc: game.yuanshen.src,
    iconAlt: game.yuanshen.alt,
    ctaLabel: '秒玩',
    ctaTone: 'quickPlay',
  },
];

/** 专题正文用的真实应用条目：图标按文件名精确取，避免名称与图标错配。 */
function topicApp(
  id: string,
  title: string,
  subtitle: string,
  iconAlt: string,
  fallbackIndex: number,
): CardListItem {
  const icon = appIconPool.find((entry) => entry.alt === iconAlt) ?? appIconPool[fallbackIndex]!;
  return {
    id,
    title,
    subtitle,
    iconSrc: icon.src,
    iconAlt: icon.alt,
    ctaLabel: '安装',
    ctaTone: 'install',
  };
}

const communicationApps: TopicMultiAppList = [
  topicApp('topic-wechat', '微信', '沟通与支付一体化', '微信', 0),
  topicApp('topic-qq', 'QQ', '文件传输与群聊', 'qq', 1),
  topicApp('topic-alipay', '支付宝', '支付、理财与服务', '支付宝', 2),
];

const readingApps: TopicMultiAppList = [
  topicApp('topic-bilibili', '哔哩哔哩', '年轻人的视频社区', '哔哩哔哩', 3),
  topicApp('topic-xiaohongshu', '小红书', '生活灵感与好物攻略', '小红书', 4),
  topicApp('topic-weibo', '微博', '热点资讯随时追', '微博', 5),
];

const campusServiceApps: TopicMultiAppList = [
  topicApp('topic-taobao', '淘宝', '想买的东西先比价', '淘宝', 6),
  topicApp('topic-taopiaopiao', '淘票票', '电影演出优惠购票', '淘票票', 7),
  topicApp('topic-qqmusic', 'QQ音乐', '歌单陪伴通勤路', 'qq音乐', 8),
];

/** 小编推荐多应用：一组 5 个，覆盖沟通、查资料、支付和通勤。 */
const editorMultiApps: TopicMultiAppList = [
  topicApp('topic-wechat', '微信', '沟通与支付一体化', '微信', 0),
  topicApp('topic-qq', 'QQ', '文件传输与群聊', 'qq', 1),
  topicApp('topic-alipay', '支付宝', '支付、理财与服务', '支付宝', 2),
  topicApp('topic-meituan', '美团', '吃喝玩乐全都有', '美团', 10),
  topicApp('topic-bilibili', '哔哩哔哩', '年轻人的视频社区', '哔哩哔哩', 3),
];

/**
 * 探索频道图文专题：只有内容区的 5 类元素，不含底部应用与滚动悬浮卡。
 * 标题与配图跟随当前卡片，保证随机换文案后详情仍与卡面一致。
 */
function buildTopicContentOnlyDetail(
  topicTitle: string,
  image: CardImageAsset,
): TopicDetailContent {
  return {
    scheme: 'topic-content-only',
    blocks: [
      {
        kind: 'text',
        text: '开学第一周最容易手忙脚乱：新宿舍还没收拾完，课表、小组作业和社团报名已经一起涌过来。很多人不是不努力，而是把时间花在了来回切换应用、反复找文件这些事情上。',
      },
      { kind: 'title', text: `${topicTitle}指南` },
      { kind: 'image', src: image.src, alt: image.alt },
      {
        kind: 'text',
        text: '我们把校园里最高频的几件事拆开看了一遍：查资料、做小组作业、处理日常缴费、通勤和睡前放松。下面这 12 款应用就是按这条使用线索挑出来的，每一款只解决一个具体问题，不需要一口气全装。',
      },
      {
        kind: 'text',
        text: '先说查资料。遇到没听过的概念，别急着抄现成结论，先看有没有相关专业的人认真讨论过。',
      },
      { kind: 'singleApp', app: topicApp('topic-zhihu', '知乎', '高质量问答社区', '知乎', 3) },
      {
        kind: 'text',
        text: '知乎更适合当作“入口”：搜到一个问题后，顺着回答里的关键词再查教材或论文。建议只关注三五个和专业课相关的领域，收藏夹按课程命名，期末复习时按课程翻一遍，比自己重新整理一遍笔记省事。',
      },
      {
        kind: 'text',
        text: '小组作业是另一件容易卡住的事。建群之前先定好谁负责整理、谁负责汇报，再把文件放进共享位置，能省掉大量“你那边有最新版吗”的来回。',
      },
      { kind: 'multiApp', apps: communicationApps },
      {
        kind: 'text',
        text: '微信适合日常沟通和收通知，QQ 的群文件和屏幕共享在交作业时更顺手，支付宝则用来处理班费、打印店和校园卡充值。三个工具各管一段，不必在每个群里都重复发一遍文件。',
      },
      {
        kind: 'text',
        text: '资料越攒越多以后，真正影响效率的是“找得到”。搜索工具和网盘最好用同一套命名规则，课程名加周次，比“新建文件夹 (3)”可靠得多。',
      },
      { kind: 'singleApp', app: topicApp('topic-quark', '夸克', '搜索、网盘与扫描', '夸克 App Logo', 9) },
      {
        kind: 'text',
        text: '夸克的扫描和网盘适合处理纸质讲义：上课拍下来的板书，当天就转成文字归档，期末不用再对着一堆模糊照片猜。搜索时尽量带上课程名和具体术语，结果会比泛泛地问一句准得多。',
      },
      {
        kind: 'text',
        text: '长时间看屏幕也需要换换脑子。短视频和图文社区不用全关，关键是把它们放在固定时段，而不是每写十分钟作业就顺手点开。',
      },
      { kind: 'multiApp', apps: readingApps },
      {
        kind: 'text',
        text: '哔哩哔哩适合找课程讲解和软件教程，小红书用来查校园周边的吃住行，微博则适合快速看一眼当天发生了什么。给自己定一个二十分钟的窗口，时间到了就退出，比强行卸载更容易坚持。',
      },
      {
        kind: 'text',
        text: '一天的节奏里，吃饭和通勤占掉的时间其实不少。提前把常去的店、要买的东西和周末的安排放进常用应用，到了现场就不用临时翻聊天记录。',
      },
      { kind: 'singleApp', app: topicApp('topic-meituan', '美团', '吃喝玩乐全都有', '美团', 10) },
      {
        kind: 'text',
        text: '美团最适合解决“今天吃什么”这种每天都会出现的小问题：先看附近评分，再看有没有到店优惠。和同学一起点单时，把地址和口味提前发到群里，能少一轮确认。',
      },
      { kind: 'multiApp', apps: campusServiceApps },
      {
        kind: 'text',
        text: '淘宝用来买宿舍缺的小物件，淘票票负责周末的电影和演出，QQ音乐则填满早晚通勤。它们不需要每天打开，但提前设置好收货地址、常去影院和常用歌单，需要时能直接进入状态。',
      },
      {
        kind: 'text',
        text: '最后提醒一句：应用只是把手头的事理顺，别让“再装一个效率工具”变成新的拖延。先从最卡住你的那一环开始，用顺了再加下一款。',
      },
    ],
  };
}

/** 小编推荐单应用：内容区第一个元素固定是单应用组（头部位置），随后才是标题与正文。 */
const editorSingleApp = topicApp('topic-zhihu', '知乎', '高质量问答社区', '知乎', 3);

const topicEditorSingleDetail: TopicDetailContent = {
  scheme: 'editor-single',
  blocks: [
    { kind: 'singleApp', app: editorSingleApp },
    { kind: 'title', text: '一款能陪你读完一学期的应用' },
    {
      kind: 'text',
      text: '这周断断续续试了七八款效率工具，最后留在手机里的只有知乎。它不是那种打开就能立刻给出答案的工具，但一门课从预习、找资料到期末复习，几乎每个环节都能用得上。尤其是遇到老师一句带过、教材又写得很抽象的概念，先看看有没有同专业的人认真解释过，往往比反复啃同一页更快。',
    },
    { kind: 'image', src: wallpaperPool[1]?.src ?? '', alt: wallpaperPool[1]?.alt ?? '详情配图' },
    {
      kind: 'text',
      text: '我自己的用法是把它当成“入口”，而不是终点。搜到一个问题之后，顺着高赞回答里的关键词继续查教材、论文或者公开课，最后把真正有用的那几段整理进自己的笔记。收藏夹按课程命名，一门课一个，期末翻起来不会像现在这样，几百条收藏躺在同一个文件夹里谁也找不到。',
    },
    {
      kind: 'text',
      text: '关注列表也值得清理一遍。刚注册的时候容易见一个关注一个，结果首页全是碎片化的段子和情绪输出。后来只留下三五个和专业课相关的领域，再屏蔽掉明显带货的账号，首页的信息密度一下就上来了，碎片时间刷十分钟也能有点收获。',
    },
    { kind: 'floatingApp', app: editorSingleApp },
    {
      kind: 'text',
      text: '真正需要提醒的是别把收藏当成学会。看到一条讲得很清楚的回答，当天就照着做一遍：把里面的方法套到自己的作业上，或者用它解释一遍给同学听。说不清楚的地方再回去补，这样一轮下来，留在脑子里的东西比收藏夹里多得多。',
    },
    {
      kind: 'text',
      text: '如果只想在手机里留一个和学习有关的应用，我会先留它。不是因为它能解决所有问题，而是它足够安静：没有强推的通知，没有必须每天签到才能解锁的功能，打开之后就是搜索框和问题列表。对容易分心的人来说，这种克制本身就是一种效率。',
    },
    {
      kind: 'text',
      text: '最后说一个很小的习惯：每次查完一个问题，顺手在笔记里写一句“这次是怎么找到答案的”。是搜索词起效了，还是某个答主的主页值得长期关注？积累几周之后，你会发现自己找资料的速度明显变快，也不再需要靠漫无目的地刷首页来碰运气。',
    },
    { kind: 'bottomApp', app: { iconSrc: editorSingleApp.iconSrc, iconAlt: editorSingleApp.iconAlt, title: '知乎', description: '有问题，就会有答案', ctaLabel: '安装' } },
  ],
};

const topicEditorMultiDetail: TopicDetailContent = {
  scheme: 'editor-multi',
  blocks: [
    {
      kind: 'text',
      text: '这组应用是按“一天的使用顺序”排的：早上看通知、白天查资料、傍晚处理支付和吃饭，晚上再和同学同步进度。不是每个都得装，按你目前最卡的那一环挑一两款就够了。',
    },
    { kind: 'title', text: '本周效率应用合集' },
    {
      kind: 'text',
      text: '先说结论：如果只能留三个，我会选微信、支付宝和哔哩哔哩。前两个负责把日常的沟通和支付跑通，最后一个负责在长时间学习之后换换脑子。剩下的几款按需补充，不必为了“看起来很高效”而全部装上。',
    },
    { kind: 'image', src: wallpaperPool[2]?.src ?? '', alt: wallpaperPool[2]?.alt ?? '详情配图' },
    {
      kind: 'text',
      text: '早上最容易浪费时间的是在各个群里翻通知。把班级群、社团群和课程群分别置顶，免打扰只留给不重要的群，起床之后花两分钟就能把当天要处理的事过一遍。文件类的往来尽量走群文件，别让一份作业在五个聊天窗口里各存一个版本。',
    },
    { kind: 'singleApp', app: appRankingItems[2]! },
    {
      kind: 'text',
      text: '陌陌更适合找同校同好：社团招新、约自习、找一起打球的人，都能用兴趣标签先筛一轮，比在几百人的大群里发一句“有人吗”有效得多。用的时候把定位和可见范围收紧一点，只对真正想参与的圈子开放。',
    },
    {
      kind: 'text',
      text: '到了饭点和周末，支付与本地生活类的应用就派上用场。提前把常去的店、常走的路线和常用的收货地址存好，临时要找优惠或者下单时能少翻好几层菜单。和同学拼单之前先把口味、地址和预算发清楚，也能避免点完再改。',
    },
    { kind: 'multiApp', apps: editorMultiApps },
    {
      kind: 'text',
      text: '这五款的分工其实很清楚：微信负责日常沟通和收通知，QQ 的群文件与屏幕共享在小组作业时更顺手，支付宝处理班费、打印店和校园卡充值，美团解决吃饭和周末安排，哔哩哔哩则用来找课程讲解和放松。它们不需要同时打开，按场景切换就行。',
    },
    {
      kind: 'text',
      text: '装完之后建议花十分钟做一次整理：把不常用的通知关掉，把常用功能放到底栏，再给每个应用设一个明确的使用场景。应用越多，越需要一个“什么时候打开它”的理由，否则它们只会把注意力切得更碎。',
    },
    {
      kind: 'text',
      text: '一周之后再回头看：哪些应用这周真的打开过，哪些只是装完就忘？把后一类卸掉，留下真正参与了生活的几款。工具的价值不在于数量，而在于你能否在需要的时候立刻想起它、并且一打开就能完成手头这件事。',
    },
  ],
};

export const cardContentFixtures = {
  'app-s': {
    kind: 'app',
    span: '1x2',
    data: {
      id: 'app-s',
      contentKind: 'app',
      title: '微信',
      subtitle: '聊天、支付与小程序都在这里',
      meta: '4万亿次安装 | 650MB',
      ctaLabel: '安装',
      ctaTone: 'install',
      iconSrc: app.wechat.src,
      iconAlt: app.wechat.alt,
      heroSrc: pickOne(appBackgroundPool, 1).src,
      heroAlt: pickOne(appBackgroundPool, 1).alt,
    },
  },
  'app-m': {
    kind: 'app',
    span: '2x4',
    data: {
      id: 'app-m',
      contentKind: 'app',
      title: '微信',
      subtitle: '聊天、支付与小程序都在这里',
      meta: '4万亿次安装 | 650MB',
      ctaLabel: '安装',
      ctaTone: 'install',
      iconSrc: app.wechat.src,
      iconAlt: app.wechat.alt,
      heroSrc: pickOne(appBackgroundPool, 2).src,
      heroAlt: pickOne(appBackgroundPool, 2).alt,
    },
  },
  'app-l': {
    kind: 'app',
    span: '2x4',
    data: {
      id: 'app-l',
      contentKind: 'app',
      title: '微信',
      subtitle: '聊天、支付与小程序都在这里',
      meta: '4万亿次安装 | 650MB',
      ctaLabel: '安装',
      ctaTone: 'install',
      iconSrc: app.wechat.src,
      iconAlt: app.wechat.alt,
    },
  },
  'wallpaper-m': {
    kind: 'wallpaper',
    span: '2x4',
    data: {
      id: 'wallpaper-m',
      contentKind: 'wallpaper',
      badge: '免费',
      eyebrow: '清新屏幕',
      title: '护眼壁纸',
      meta: '4518人收藏',
      ctaLabel: '预览',
      ctaTone: 'preview',
      heroSrc: valley.src,
      heroAlt: valley.alt,
    },
  },
  'wallpaper-topic-m': {
    kind: 'wallpaperTopic',
    span: '2x4',
    data: {
      id: 'wallpaper-topic-m',
      contentKind: 'wallpaperTopic',
      eyebrow: '萌力全开',
      title: '可爱萌宠暴击',
      gallery: [gallery.pets, clouds, field, valley, sky],
    },
  },
  'ranking-app-m': {
    kind: 'ranking',
    span: '2x4',
    data: {
      id: 'ranking-app-m',
      contentKind: 'ranking',
      rankingSubject: 'app',
      eyebrow: '应用榜',
      title: '本周热门榜',
      listGroups: buildRankingGroups(appRankingItems),
    },
  },
  'ranking-game-m': {
    kind: 'ranking',
    span: '2x4',
    data: {
      id: 'ranking-game-m',
      contentKind: 'ranking',
      rankingSubject: 'miniGame',
      eyebrow: '小游戏榜',
      title: '本周飙升榜',
      listGroups: buildRankingGroups(miniGameRankingItems),
    },
  },
  'topic-featured-m': {
    kind: 'topic',
    span: '2x4',
    data: {
      id: 'topic-featured-m',
      contentKind: 'topic',
      topicStyle: 'featured',
      eyebrow: '小编推荐',
      title: '校园自我提升',
      subtitle: '我们挑选了12款高效工具与内容应用',
      heroSrc: topicHero.src,
      heroAlt: topicHero.alt,
      iconStrip: [app.zhihu, app.alipay, game.jinchan].map((entry) => ({
        src: entry.src,
        alt: entry.alt,
      })),
      detailParagraphs: [
        '校园生活节奏快，碎片时间多。我们挑选了 12 款真正能帮你高效自我提升的工具与内容应用，覆盖学习、记录、阅读、社交。',
        '从知识分享社区到效率工具，每一款都经过编辑深度试用，不堆数量、只看口碑。点开看完整推荐理由与使用心得。',
        '本期还附带 3 份编辑独家学习清单，助你在新学期快人一步。',
      ],
      detailContent: buildTopicContentOnlyDetail('校园自我提升', wallpaperPool[0]!),
    },
  },
  'editor-single-m': {
    kind: 'topic',
    span: '2x4',
    data: {
      id: 'editor-single-m',
      contentKind: 'topic',
      topicStyle: 'featured',
      eyebrow: '小编推荐',
      title: '小编推荐单个',
      subtitle: '一款真正能提升效率的应用',
      heroSrc: topicHero.src,
      heroAlt: topicHero.alt,
      iconStrip: [app.zhihu, app.qq, app.alipay, app.meituan].map((entry) => ({
        src: entry.src,
        alt: entry.alt,
      })),
      detailContent: topicEditorSingleDetail,
    },
  },
  'editor-multi-m': {
    kind: 'topic',
    span: '2x4',
    data: {
      id: 'editor-multi-m',
      contentKind: 'topic',
      topicStyle: 'featured',
      eyebrow: '小编推荐',
      title: '小编推荐多应用',
      subtitle: '一组覆盖校园常用场景的应用',
      heroSrc: topicHero.src,
      heroAlt: topicHero.alt,
      iconStrip: [app.wechat, app.zhihu, app.alipay, app.pdd].map((entry) => ({
        src: entry.src,
        alt: entry.alt,
      })),
      detailContent: topicEditorMultiDetail,
    },
  },
  'ranking-marquee': {
    kind: 'topic',
    span: '2x4',
    data: {
      id: 'ranking-marquee',
      contentKind: 'topic',
      topicStyle: 'standard',
      eyebrow: '应用榜',
      title: '本周热门榜',
      iconStrip: [app.instagram, app.zhihu, app.qq, app.weibo, app.meituan, app.wechat].map(
        (entry) => ({ src: entry.src, alt: entry.alt }),
      ),
      listGroups: buildRankingGroups(appRankingItems),
    },
  },
} satisfies Record<string, CardFixture>;

export type CardFixtureKey = keyof typeof cardContentFixtures;

export const cardSpecRows: CardSpecRow[] = [
  {
    label: '应用',
    kind: 'app',
    s: [{ fixtureKey: 'app-s' }],
    m: [{ fixtureKey: 'app-m' }, { fixtureKey: 'app-l' }],
  },
  {
    label: '壁纸',
    kind: 'wallpaper',
    m: [{ fixtureKey: 'wallpaper-m' }],
  },
  {
    label: '壁纸专题',
    kind: 'wallpaperTopic',
    m: [{ fixtureKey: 'wallpaper-topic-m' }],
  },
  {
    label: '榜单',
    kind: 'ranking',
    m: [{ fixtureKey: 'ranking-app-m' }, { fixtureKey: 'ranking-game-m' }, { fixtureKey: 'ranking-marquee' }],
  },
  {
    label: '专题',
    kind: 'topic',
    m: [
      { fixtureKey: 'topic-featured-m' },
      { fixtureKey: 'editor-single-m' },
      { fixtureKey: 'editor-multi-m' },
    ],
  },
];

const designPreviewOrder: CardFixtureKey[] = [
  'app-s',
  'app-m',
  'app-l',
  'wallpaper-m',
  'wallpaper-topic-m',
  'ranking-app-m',
  'ranking-game-m',
  'ranking-marquee',
  'topic-featured-m',
];

const designPreviewCells = designPreviewOrder.map((fixtureKey, index) => {
  const fixture = cardContentFixtures[fixtureKey];
  return {
    id: `preview-${fixtureKey}`,
    span: fixture.span,
    data: {
      ...fixture.data,
      id: `preview-${fixtureKey}`,
      displayOrder: index + 1,
    },
  };
});

const demoSequence: CardFixtureKey[] = [
  'app-s',
  'app-m',
  'wallpaper-m',
  'ranking-app-m',
  'wallpaper-topic-m',
  'topic-featured-m',
  'editor-multi-m',
  'ranking-game-m',
  'ranking-marquee',
  'app-l',
  'app-s',
  'ranking-app-m',
  'app-m',
  'wallpaper-topic-m',
  'ranking-game-m',
  'wallpaper-m',
  'topic-featured-m',
  'editor-multi-m',
  'app-l',
  'ranking-marquee',
  'app-s',
  'app-m',
  'ranking-game-m',
  'wallpaper-m',
  'ranking-app-m',
  'wallpaper-topic-m',
  'topic-featured-m',
  'editor-multi-m',
  'ranking-marquee',
  'app-l',
];

// ─── 随机名称池 ───────────────────────────────────────────────────────────────

const APP_NAMES = [
  '微信', '支付宝', '淘宝', '美团', '拼多多', '知乎', '微博', 'B站',
  '小红书', '携程', '夸克', '闲鱼', 'QQ', 'QQ音乐', '陌陌', '抖音',
  '快手', '网易云', '高德地图', '百度地图', '钉钉', '飞书', '腾讯视频',
  '爱奇艺', '优酷', '芒果TV', '京东', '饿了么', '滴滴', '哈啰',
] as const;

const MINI_GAME_NAMES = [
  '塔防攻略', '街机快冲', '2048烧脑', '疯狂像素城', '小人快跑',
  '地下城冒险', '宠物消除乐', '糖果连连看', '地铁竞速', '荒野弹射',
  '勇者切水果', '迷你碰碰车', '跑酷学院', '喵喵弹球', '地下迷宫',
  '乱斗擂台', '像素保卫战', '海岛经营', '弹弹球大战', '消消乐进阶',
  '飞机大战', '贪吃蛇进化', '方块消除', '跳一跳', '滚球挑战',
] as const;

// 壁纸/壁纸专题 主标题（≤7字）
const WALLPAPER_TITLES = [
  '自然风光', '城市夜景', '星空银河', '极光奇观', '海浪礁石',
  '森林晨雾', '雪山倒影', '沙漠日落', '樱花飞舞', '秋叶金黄',
  '深海生物', '云海翻涌', '古城黄昏', '霓虹都市', '草原牧歌',
] as const;

// 壁纸/壁纸专题 副标题（≤7字）
const WALLPAPER_SUBTITLES = [
  '精选高清壁纸', '每日更新', '4K 超清画质', '免费下载使用',
  '摄影师精选', '治愈系风景', '手机专属尺寸', '多种风格可选',
] as const;

// 专题 主标题（≤7字）
const TOPIC_TITLES = [
  '校园自我提升', '职场效率工具', '生活好物推荐', '健康运动必备',
  '美食探店神器', '旅行出行必备', '学习提分利器', '理财入门首选',
  '影音娱乐精选', '社交互动热门',
] as const;

// 专题 副标题（≤7字）
const TOPIC_SUBTITLES = [
  '小编推荐', '本周热门', '精品合集', '限时推荐',
  '用户最爱', '新品上线', '口碑之选', '编辑精选',
] as const;

/**
 * 从 pool 中取 n 个不相邻重复的元素（相邻两个不同）
 * 用于轮播图标/图片去重
 */
function pickNonAdjacent<T>(pool: readonly T[], count: number, seed: number): T[] {
  if (pool.length === 0) return [];
  const result: T[] = [];
  let lastIdx = -1;
  for (let i = 0; i < count; i++) {
    const rng = mulberry32((seed + i * 0x9e3779b9) >>> 0);
    let idx = Math.floor(rng() * pool.length);
    // 如果与上一个相同且 pool 长度 > 1，换一个
    if (idx === lastIdx && pool.length > 1) {
      idx = (idx + 1) % pool.length;
    }
    result.push(pool[idx]!);
    lastIdx = idx;
  }
  return result;
}

/**
 * 为 demo 卡片按 index 随机取素材和名称
 * 每种内容类型从各自 pool 取，index 不同则取不同图，不重复固定
 */
function buildDemoData(
  fixtureKey: CardFixtureKey,
  id: string,
  index: number,
  pinnedHero?: CardImageAsset,
  sharedApps: readonly SharedAppRecord[] = [],
): CardData {
  const fixture = cardContentFixtures[fixtureKey];
  /* 每个 fixture 都是字面量对象，直接取 .data 会被推成几十个成员的联合类型，
     后续按 kind 分支读 detailContent / iconStrip 等字段全部报“不存在”。
     这里显式落到公共数据模型上，字段类型与运行时一致。 */
  const base: CardData = fixture.data;
  const seed = index * 2654435761;

  switch (fixture.kind) {
    case 'app':
    case 'quickApp': {
      const icon = pickOne(appIconPool, seed, 0x1a2b3c);
      const hero = pinnedHero ?? pickOne(appBackgroundPool, seed, 0x4d5e6f);
      /* 共享池存在时整条记录一起取：名称 / 图标 / 封面 / 简介 / 安装次数与大小
         全部来自站点同一份应用数据，卡面与二级页不会再对不上。 */
      const shared = sharedApps.length > 0 ? pickOne(sharedApps, seed, 0x2f3e4d) : null;
      const title = shared?.name ?? pickOne(APP_NAMES, seed, 0x9f8e7d);
      /* S 卡背后的图标瀑布同样换成站点应用图标，避免卡面还是另一套素材。 */
      const sharedStrips = sharedApps
        .filter((entry) => entry.iconSrc)
        .map((entry) => ({ src: entry.iconSrc!, alt: entry.name }));
      const strip = sharedStrips.length >= 5
        ? pickNonAdjacent(sharedStrips, 5, seed + 0x3333)
        : [];
      return {
        ...base,
        id,
        appId: shared?.id,
        title,
        subtitle: (shared ? sharedAppLine(shared) : '') || base.subtitle,
        meta: (shared ? sharedAppMeta(shared) : '') || base.meta,
        iconSrc: shared?.iconSrc || icon.src,
        iconAlt: shared?.name || icon.alt,
        heroSrc: shared?.coverSrc || hero.src,
        heroAlt: shared?.name || hero.alt,
        iconStrip: strip.length >= 5 ? strip : base.iconStrip,
      };
    }
    case 'wallpaper': {
      const hero = pickOne(wallpaperPool, seed, 0xd0e1f2);
      const title = pickOne(WALLPAPER_TITLES, seed, 0xa1b2c3);
      const subtitle = pickOne(WALLPAPER_SUBTITLES, seed, 0xd4e5f6);
      return { ...base, id, title, eyebrow: subtitle, heroSrc: hero.src, heroAlt: hero.alt };
    }
    case 'wallpaperTopic': {
      // 马赛克图块：相邻不重复，数量足够循环（取 12 张）
      const gallery: CardImageAsset[] = pickNonAdjacent(wallpaperPool, 12, seed).map((e) => ({
        src: e.src,
        alt: e.alt,
      }));
      const title = pickOne(WALLPAPER_TITLES, seed, 0xb2c3d4);
      const subtitle = pickOne(WALLPAPER_SUBTITLES, seed, 0xe5f6a7);
      return { ...base, id, title, eyebrow: subtitle, gallery };
    }
    case 'ranking': {
      // 榜单列表项 icon：
      //   rankingSubject === 'app' → appIconPool
      //   rankingSubject === 'miniGame' / 'game' → miniGameIconPool（小游戏icon）
      const pool = base.rankingSubject === 'app' ? appIconPool : miniGameIconPool;
      const namePool = base.rankingSubject === 'app' ? APP_NAMES : MINI_GAME_NAMES;
      const sharedPool = base.rankingSubject === 'app' ? sharedApps : [];
      const groups = (base.listGroups ?? []).map((group, gi) => ({
        ...group,
        items: group.items.map((item, ii) => {
          const icon = pickOne(pool, seed + gi * 100 + ii, 0xf5a6b7);
          const shared = sharedPool.length > 0
            ? pickOne(sharedPool, seed + gi * 100 + ii, 0x6a7b8c)
            : null;
          const name = shared?.name ?? pickOne(namePool, seed + gi * 100 + ii, 0x1a2b3c);
          return {
            ...item,
            appId: shared?.id,
            title: name,
            subtitle: (shared ? sharedAppLine(shared) : '') || item.subtitle,
            iconSrc: shared?.iconSrc || icon.src,
            iconAlt: name,
          };
        }),
      }));
      return { ...base, id, listGroups: groups };
    }
    case 'topic': {
      /* 专题 / 小编推荐的封面同样走站点 banner 库：探索里看到的图与精选卡片一致。 */
      const coveredApps = sharedApps.filter((entry) => entry.coverSrc);
      const sharedCover = coveredApps.length > 0
        ? pickOne(coveredApps, seed, 0x8b9cad)
        : null;
      const hero: CardImageAsset = sharedCover
        ? { src: sharedCover.coverSrc!, alt: sharedCover.name }
        : pickOne(topicHeroPool, seed, 0xc8d9ea);
      /* 小编推荐的两种卡要能被认出来（点进去的详情结构不同），
         标题与角标保持固定；其余专题卡继续随机换文案与封面。 */
      const isEditorCard = base.id === 'editor-single-m' || base.id === 'editor-multi-m';
      const title = isEditorCard ? (base.title ?? "") : pickOne(TOPIC_TITLES, seed, 0xf1a2b3);
      const subtitle = isEditorCard ? base.eyebrow : pickOne(TOPIC_SUBTITLES, seed, 0xc4d5e6);
      // iconStrip 相邻不重复
      const stripCount = (base.iconStrip ?? []).length || 6;
      const sharedStrips = sharedApps
        .filter((entry) => entry.iconSrc)
        .map((entry) => ({ src: entry.iconSrc!, alt: entry.name }));
      const iconStrip = pickNonAdjacent(
        sharedStrips.length > 0 ? sharedStrips : appIconPool,
        stripCount,
        seed + 0x7890,
      ).map((e) => ({
        src: e.src,
        alt: e.alt,
      }));
      /* 探索频道图文专题统一走内容区方案；但带 listGroups 的榜单跑马灯
         仍以应用列表作为二级详情，不能被图文详情覆盖。 */
      const hasListDetail = (base.listGroups ?? []).length > 0;
      const detailContent = isEditorCard || hasListDetail
        ? base.detailContent
        : buildTopicContentOnlyDetail(title, { src: hero.src, alt: hero.alt });
      return {
        ...base,
        id,
        title,
        /* 只有「小编推荐」系列会随机换角标；标准专题卡的角标保持原值，
           避免看起来像小编推荐、点进去却是另一套列表详情。 */
        eyebrow: isEditorCard ? base.eyebrow : base.topicStyle === 'featured' ? subtitle : base.eyebrow,
        heroSrc: hero.src,
        heroAlt: hero.alt,
        iconStrip,
        detailContent,
      };
    }
    default:
      return { ...base, id };
  }
}

function getDemoFixtureKey(index: number, refreshSeed: number): CardFixtureKey {
  if (index === 0) return 'app-m';
  if (index === 1) return 'app-s';

  const seededIndex = index + refreshSeed * 10000;
  return demoSequence[seededIndex % demoSequence.length]!;
}

export function buildBandDemoCells(
  count: number,
  refreshSeed = 0,
  sharedApps: readonly SharedAppRecord[] = [],
) {
  return Array.from({ length: count }, (_, index) => {
    // 保持首屏 S/M 卡固定，避免刷新后首个 S 卡被其他内容顶替
    const fixtureKey = getDemoFixtureKey(index, refreshSeed);
    const seededIndex = index + refreshSeed * 10000;
    const cycle = Math.floor(index / demoSequence.length);
    const id = `demo-${refreshSeed}-${cycle + 1}-${fixtureKey}-${index + 1}`;
    return {
      id,
      span: cardContentFixtures[fixtureKey].span,
      data: {
        ...buildDemoData(
          fixtureKey,
          id,
          seededIndex,
          index === 0 ? exploreFirstAppHero : undefined,
          sharedApps,
        ),
        displayOrder: index + 1,
      },
    };
  });
}

const bandDemoCells = buildBandDemoCells(96);

export const wallpaperTopicPalette = ['#2D3A51', '#31423C', '#453F38'] as const;

export const topicStandardGradients = [
  ['#88CDFF', '#E9FFED'],
  ['#ADC0FC', '#FFF5F5'],
  ['#FFC7E2', '#FFF5E0'],
] as const;

export const quickLaunchAssets = {
  glyph: glyphs.quickApp,
  more: glyphs.more,
};
