/* 榜单卡配色序列。
 *
 * 规则：只使用 functional 九色各自的 level-1（背景色）与 level-5（点击色），
 * 九色随机取用，相邻两张卡不得同色。颜色值本身仍由 styles.css 的
 * .ranking-card[data-ranking-color="..."] 映射到 token，这里只负责选色。
 *
 * 「随机」用固定种子的伪随机实现：同一条轨道每次渲染、每次 SSR 重建都得到
 * 同一条序列，避免页面重渲染或重新构建时卡片跳色；视觉上仍是九色乱序铺开。
 * 取色采用「洗牌发牌」：每 9 张把九色洗一遍再依次发出，牌堆用完重新洗牌，
 * 若新牌堆首色与上一张相同就把首色和牌堆里另一张换位，因此相邻永不同色，
 * 每一轮九色各出现一次，分布比逐张独立随机更均匀。 */

export const RANKING_CARD_COLORS = Object.freeze([
  "red",
  "orange",
  "yellow",
  "green",
  "teal",
  "blue",
  "purple",
  "vividred",
  "graphite",
]);

/* 字符串种子 → 32 位整数（FNV-1a），保证同一段文字每次得到同一个随机序列。 */
const hashSeed = (seed) => {
  const text = String(seed);
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/* mulberry32：短小的 32 位 PRNG，足够做视觉乱序，且不依赖 Math.random。 */
const createRandom = (seed) => {
  let state = hashSeed(seed);
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = (items, random) => {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapWith = Math.floor(random() * (index + 1));
    [next[index], next[swapWith]] = [next[swapWith], next[index]];
  }
  return next;
};

/* 返回 count 张卡依次使用的色系；相邻两张保证不同色。 */
export const rankingCardColors = (count, seed = "ranking-card") => {
  const total = Math.max(0, Math.floor(count));
  const random = createRandom(seed);
  const colors = [];
  let deck = [];
  while (colors.length < total) {
    if (deck.length === 0) {
      deck = shuffle(RANKING_CARD_COLORS, random);
      const previous = colors[colors.length - 1];
      if (deck[0] === previous) {
        const swapWith = 1 + Math.floor(random() * (deck.length - 1));
        [deck[0], deck[swapWith]] = [deck[swapWith], deck[0]];
      }
    }
    colors.push(deck.shift());
  }
  return colors;
};

/* 单张卡（组件页样件）取序列首色。 */
export const rankingCardColorAt = (index = 0, seed = "ranking-card") =>
  rankingCardColors(index + 1, seed)[index];
