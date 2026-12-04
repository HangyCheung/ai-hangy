import { useCallback, useEffect, useRef, useState } from "react";
import { MOTION } from "./layout-rules.js";

/* 弹层「满入快出」统一退场：
   入场由 CSS 的 dp-*-in 播放（base 250ms 播满），关闭时先挂 data-closing
   让 dp-*-out 播完（exit 250ms），再真正执行卸载 / 退栈。

   所有弹层共用同一套时长，不在调用处另写毫秒数：
   - 入场：--dp-motion-base（250ms）+ --dp-ease-standard
   - 退场：--dp-motion-exit（250ms）+ --dp-ease-exit
   减少动态效果时直接跳过，关闭回调立即执行。 */
export function useExitTransition(onDone) {
  const [closing, setClosing] = useState(false);
  const timer = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  /* 重复调用只认第一次，避免连点遮罩 / 关闭按钮把回调排两遍。 */
  const close = useCallback((...args) => {
    if (timer.current) return;
    const reduced = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      done.current?.(...args);
      return;
    }
    setClosing(true);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      setClosing(false);
      done.current?.(...args);
    }, MOTION.exit.duration);
  }, []);

  return { closing, close };
}