#!/usr/bin/env python3
"""把真机预览详情页截图转成 AVIF，并改写引用。

截图是发布包里体积最大的一块（1500+ 张），转 AVIF 后能压到 1/5 左右；
引用出现在 generated/device-preview 的静态 HTML 与 data/*.json 里。

用法：python3 scripts/convert-shots-to-avif.py <publish-dir> [max-edge] [quality]
"""

import os
import re
import sys

from PIL import Image


def main():
    root = os.path.abspath(sys.argv[1])
    edge = int(sys.argv[2]) if len(sys.argv) > 2 else 500
    quality = int(sys.argv[3]) if len(sys.argv) > 3 else 26
    shots = os.path.join(root, "generated/device-preview/media/shots")
    if not os.path.isdir(shots):
        print("no shots dir:", shots, file=sys.stderr)
        return 1

    before = after = 0
    count = 0
    for name in os.listdir(shots):
        if not name.lower().endswith((".jpg", ".jpeg")):
            continue
        src = os.path.join(shots, name)
        dst = os.path.join(shots, os.path.splitext(name)[0] + ".avif")
        before += os.path.getsize(src)
        with Image.open(src) as image:
            width, height = image.size
            scale = min(1, edge / max(width, height))
            if scale < 1:
                image = image.resize(
                    (max(1, round(width * scale)), max(1, round(height * scale))),
                    Image.LANCZOS,
                )
            image.convert("RGB").save(dst, "AVIF", quality=quality, speed=8)
        after += os.path.getsize(dst)
        os.unlink(src)
        count += 1

    pattern = re.compile(r"(media/shots/[A-Za-z0-9._-]+)\.(?:jpg|jpeg)")
    rewritten = 0
    for folder, _, files in os.walk(root):
        for name in files:
            if os.path.splitext(name)[1].lower() not in {".html", ".json", ".js", ".css"}:
                continue
            path = os.path.join(folder, name)
            try:
                text = open(path, encoding="utf-8", errors="ignore").read()
            except OSError:
                continue
            out = pattern.sub(r"\1.avif", text)
            if out != text:
                open(path, "w", encoding="utf-8").write(out)
                rewritten += 1

    print(f"{count} shots -> avif {before / 1048576:.1f}MB -> {after / 1048576:.1f}MB, refs in {rewritten} files")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
