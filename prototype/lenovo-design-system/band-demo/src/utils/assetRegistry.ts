/* ─────────────────────────────────────────────────────────────────────────────
 * 素材自动注册：往 src/assets/cards/<分类>/ 里扔图即可，无需改代码。
 *
 *   cards/应用icon/        → 应用 S/M/L 卡图标 + 应用榜列表项随机池
 *   cards/游戏icon/        → 游戏 S/M/L 卡图标 + 游戏榜列表项随机池
 *   cards/小游戏icon/      → 小游戏/快应用榜列表项随机池
 *   cards/应用背景/        → 应用 M/L 卡 hero 背景随机池（缺则回退到壁纸/）
 *   cards/游戏背景/        → 游戏 M/L 卡 hero 背景随机池
 *   cards/壁纸/            → 壁纸卡 + 壁纸专题马赛克随机池
 *   cards/专题封面/        → 专题精选卡 hero 随机池
 *   cards/xiangqing/应用详情/ → 应用/游戏/快应用二级详情随机池
 *   cards/xiangqing/榜单详情/ → 榜单二级详情随机池
 *   cards/xiangqing/专题详情/ → 专题二级详情随机池
 *   system/                → 系统图标（更多/翅膀/快应用闪电等），不要随意改
 *
 * 文件名（不含扩展名）= alt 文本。支持 .png/.jpg/.jpeg/.webp/.svg。
 *
 * 为兼容现有 demo（如 app.wechat 这种命名引用），下面保留了一份
 *  "英文 key → 中文文件名" 的映射；找不到对应文件会回退到池里第 N 张。
 * ──────────────────────────────────────────────────────────────────────────── */

export interface AssetEntry {
  src: string;
  alt: string;
}

type GlobModule = { default: string };

function buildPool(modules: Record<string, GlobModule>): AssetEntry[] {
  return Object.entries(modules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([path, mod]) => {
      const file = path.split('/').pop()!;
      const alt = file.replace(/\.[^.]+$/, '');
      return { src: mod.default, alt };
    });
}

/** 从池里按 alt 精确取，没有则按 fallback 索引取 */
function named(pool: readonly AssetEntry[], alt: string, fallbackIndex = 0): AssetEntry {
  return pool.find((e) => e.alt === alt) ?? pool[fallbackIndex] ?? pool[0]!;
}

/* ─── 池：drop-in 自动收集 ───────────────────────────────────────────────── */

export const appIconPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/应用icon/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const gameIconPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/游戏icon/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const miniGameIconPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/小游戏icon/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const appBackgroundPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/应用背景/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const gameCoverPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/游戏背景/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const wallpaperPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/壁纸/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const topicHeroPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/专题封面/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const appDetailPool = buildPool(
  import.meta.glob<GlobModule>('../assets/xiangqing/应用详情/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const rankingDetailPool = buildPool(
  import.meta.glob<GlobModule>('../assets/xiangqing/榜单详情/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const wallpaperTopicPool = buildPool(
  import.meta.glob<GlobModule>('../assets/cards/壁纸专题/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

export const topicDetailPool = buildPool(
  import.meta.glob<GlobModule>('../assets/xiangqing/专题详情/*.{png,jpg,jpeg,webp,svg}', { eager: true }),
);

/** 应用 M/L 卡的 hero 背景：未单独提供则回退到壁纸池 */
const effectiveAppBackgroundPool: readonly AssetEntry[] =
  appBackgroundPool.length > 0 ? appBackgroundPool : wallpaperPool;

/* ─── 系统图标：手动登记（不应被业务文件夹覆盖） ─────────────────────────── */

import quickAppGlyph from '@/assets/system/小游戏快应用icon.svg';
import moreIcon from '@/assets/system/更多.svg';
import wallpaperVipIcon from '@/assets/system/壁纸会员icon.svg';
import wingBlue from '@/assets/system/翅膀/蓝.svg';
import wingGreen from '@/assets/system/翅膀/绿.svg';

import appAsset1 from '@/assets/cards/app/1.webp';
import appAsset2 from '@/assets/cards/app/2.webp';
import appAsset3 from '@/assets/cards/app/3.webp';
import appAsset4 from '@/assets/cards/app/4.webp';
import appAsset5 from '@/assets/cards/app/5.webp';

/* ─── 兼容层：英文 key → 中文文件名查找 ──────────────────────────────────── */

const APP_NAME_MAP = {
  wechat: '微信',
  zhihu: '知乎',
  pdd: '拼多多',
  momo: '陌陌',
  instagram: 'ins',
  weibo: '微博',
  qq: 'qq',
  alipay: '支付宝',
  meituan: '美团',
  bilibili: 'b站',
  toutiao: '今日头条极速版',
  douban: '豆瓣',
} as const;

const GAME_NAME_MAP = {
  wangzhe: '王者荣耀',
  jinchan: '金铲铲之战',
  eggParty: '蛋仔派对',
  yuanshen: '原神【游戏图标 Game Logo icon】@ANNRAY!',
  templeRun: '神庙逃亡2',
  miniWorld: '迷你世界',
} as const;

type AppKey = keyof typeof APP_NAME_MAP;
type GameKey = keyof typeof GAME_NAME_MAP;

const app = Object.fromEntries(
  (Object.entries(APP_NAME_MAP) as [AppKey, string][]).map(([key, alt]) => [key, named(appIconPool, alt)]),
) as Record<AppKey, AssetEntry>;

const game = Object.fromEntries(
  (Object.entries(GAME_NAME_MAP) as [GameKey, string][]).map(([key, alt]) => [key, named(gameIconPool, alt)]),
) as Record<GameKey, AssetEntry>;

/* ─── 对外导出（保持原 shape，cardContentFixtures.ts 不需要改） ───────────── */

export const assetRegistry = {
  icons: {
    app,
    game,
    glyphs: {
      quickApp: { src: quickAppGlyph, alt: '快应用闪电角标' },
      wallpaperVip: { src: wallpaperVipIcon, alt: '壁纸会员' },
      more: { src: moreIcon, alt: '更多' },
      wingGreen: { src: wingGreen, alt: '绿色翅膀' },
      wingBlue: { src: wingBlue, alt: '蓝色翅膀' },
    },
  },
  hero: {
    penguin: named(gameCoverPool, '73e2fc620c6226837f682de0e2c5dfab_1629900678 (686×368) _金铲铲之战_T2021', 0),
    fantasy: named(gameCoverPool, '查看图片 4', 1),
    topicHero: topicHeroPool[0] ?? gameCoverPool[0]!,
  },
  wallpapers: {
    clouds: named(wallpaperPool, '(817) Pinterest', 0),
    field: named(wallpaperPool, '(817) Pinterest 3', 1),
    sky: named(wallpaperPool, '小米12 Pro', 2),
    valley: named(wallpaperPool, 'iQOO Neo 6 (SE) Wallpapers', 3),
    wide: named(wallpaperPool, 'iOS 26 and iPhone 17 Air, PRO Max and Ultra concept wallpapers', 4),
  },
  gallery: {
    pets: named(gameCoverPool, '查看图片 5', 0),
    wide: named(wallpaperPool, 'iOS 26 and iPhone 17 Air, PRO Max and Ultra concept wallpapers', 4),
    sky: named(wallpaperPool, '小米12 Pro', 2),
    valley: named(wallpaperPool, 'iQOO Neo 6 (SE) Wallpapers', 3),
    field: named(wallpaperPool, '(817) Pinterest 3', 1),
  },
  detail: {
    app: appDetailPool,
    ranking: rankingDetailPool,
    topic: topicDetailPool,
  },
  appAssets: [
    { src: appAsset1, alt: '素材1' },
    { src: appAsset2, alt: '素材2' },
    { src: appAsset3, alt: '素材3' },
    { src: appAsset4, alt: '素材4' },
    { src: appAsset5, alt: '素材5' },
  ],
  wallpaperTopicPool,
} as const;

export { effectiveAppBackgroundPool as resolvedAppBackgroundPool };
