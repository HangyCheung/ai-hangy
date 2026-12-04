#!/usr/bin/env python3
"""把发布目录里的 PNG 转成 WebP 并改写引用。

只处理能唯一对上的文件：包内同名 png 只有一份、且文本里出现 `<name>.png` 字面量时，
才转换并改写。外部 URL（http/https）与同名多份的图片一律不动。

用法：python3 scripts/convert-png-to-webp.py <publish-dir> [quality]
由 scripts/publish-preview.mjs 在压图之后调用。
"""

import os
import re
import sys

from PIL import Image

TEXT_EXT = {".js", ".css", ".json", ".html", ".svg", ".webmanifest"}
# 图片名允许出现在路径中间，但左右不能紧邻标识符字符，避免误伤更长的名字。
NAME_CHARS = r"[A-Za-z0-9@._+-]"


def main():
    root = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
    quality = int(sys.argv[2]) if len(sys.argv) > 2 else 82

    # 1. 收集包内 png，同名多份的跳过（无法安全判断引用指向哪一份）
    seen = {}
    for folder, _, files in os.walk(root):
        for name in files:
            if name.lower().endswith(".png"):
                seen.setdefault(name, []).append(os.path.join(folder, name))
    unique = {n: v[0] for n, v in seen.items() if len(v) == 1}
    dup = sorted(n for n, v in seen.items() if len(v) > 1)
    print(f"png: total={sum(len(v) for v in seen.values())} unique={len(unique)} dup={len(dup)}")

    # 2. 转换
    before = after = 0
    converted = []
    for name, path in sorted(unique.items()):
        size = os.path.getsize(path)
        dst = os.path.splitext(path)[0] + ".webp"
        try:
            with Image.open(path) as im:
                keep_alpha = im.mode in ("RGBA", "LA") or (
                    im.mode == "P" and "transparency" in im.info
                )
                out = im.convert("RGBA") if keep_alpha else im.convert("RGB")
                out.save(dst, "WEBP", quality=quality, method=4)
            new_size = os.path.getsize(dst)
        except Exception as exc:  # 解不开或存不了就保留原图
            print(f"  skip {name}: {exc}")
            continue
        if new_size >= size:
            os.unlink(dst)
            continue
        os.unlink(path)
        before += size
        after += new_size
        converted.append(name)

    saved = (before - after) / 1048576
    print(
        f"converted {len(converted)}: {before / 1048576:.2f}MB -> "
        f"{after / 1048576:.2f}MB (save {saved:.2f}MB)"
    )

    # 3. 改写引用：按文件名逐个精确替换，跳过 http(s) 开头的 URL
    changed_files = changed_refs = 0
    for name in converted:
        stem = re.escape(os.path.splitext(name)[0])
        # 左边只排除「更长的文件名」（如 clean-2\\clean.png），路径分隔符 / 必须允许，
        # 否则 /device-preview/a/b/clean.png 这种常规写法会被漏掉。
        pat = re.compile(rf"(?<!{NAME_CHARS}){stem}\.png")
        for folder, _, files in os.walk(root):
            for fname in files:
                if os.path.splitext(fname)[1].lower() not in TEXT_EXT:
                    continue
                p = os.path.join(folder, fname)
                try:
                    text = open(p, encoding="utf-8").read()
                except (UnicodeDecodeError, OSError):
                    continue
                if ".png" not in text:
                    continue
                # 前面是 http(s):// 域名路径的（外链图）保持原样
                new_text, n = pat.subn(
                    lambda m: (
                        m.group(0)
                        if re.search(
                            r"https?://[^\s\"'`]*$", text[max(0, m.start() - 200):m.start()]
                        )
                        else m.group(0)[:-4] + ".webp"
                    ),
                    text,
                )
                if n:
                    open(p, "w", encoding="utf-8").write(new_text)
                    changed_files += 1
                    changed_refs += n
    print(f"rewrote {changed_refs} refs in {changed_files} files")

    # 4. 动态拼接的引用（如 `/downloads/${n}.png`、`/history-${i}.png`）里没有完整文件名，
    #    逐个替换够不到，转换后原 PNG 又已删除，页面会出破图。这里按「字面前缀 + ${...} + .png」
    #    兜底：前缀抓到最后一个 / 为止是目录，剩下的字面量是文件名开头。只有该目录里已经
    #    没有任何 PNG 残留（且没有再出现以该字面量开头的 PNG）时才改成 .webp，
    #    这样同名多份被跳过的目录不会被误改。
    dyn_pat = re.compile(rf"([{NAME_CHARS[1:-1]}/]*/)?([{NAME_CHARS[1:-1]}]*)\$\{{[^}}]*\}}\.png")
    dyn_files = dyn_refs = 0

    def dir_has_png(dir_path, name_prefix=""):
        try:
            names = os.listdir(dir_path)
        except OSError:
            # 目录解析不出来时保守不动，宁可留 PNG 引用也不改成不存在的 WebP。
            return True
        return any(
            n.lower().endswith(".png") and n.startswith(name_prefix) for n in names
        )

    for folder, _, files in os.walk(root):
        for fname in files:
            if os.path.splitext(fname)[1].lower() not in TEXT_EXT:
                continue
            p = os.path.join(folder, fname)
            try:
                text = open(p, encoding="utf-8").read()
            except (UnicodeDecodeError, OSError):
                continue
            if "${" not in text or ".png" not in text:
                continue

            def swap(m):
                dir_prefix = m.group(1) or ""
                if "http" in dir_prefix:
                    return m.group(0)
                rel_dir = os.path.dirname(dir_prefix.lstrip("/"))
                target = os.path.join(root, rel_dir) if rel_dir else root
                if dir_has_png(target, m.group(2) or ""):
                    return m.group(0)
                return m.group(0)[:-4] + ".webp"

            new_text, n = dyn_pat.subn(swap, text)
            if n and new_text != text:
                open(p, "w", encoding="utf-8").write(new_text)
                dyn_files += 1
                dyn_refs += n
    if dyn_refs:
        print(f"rewrote {dyn_refs} dynamic refs in {dyn_files} files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
