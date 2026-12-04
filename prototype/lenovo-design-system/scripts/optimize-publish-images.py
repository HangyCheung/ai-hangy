#!/usr/bin/env python3
"""发布包图片限边压缩：jpg / webp / png 超长边时等比缩小，jpg / webp 降质量。

用法：python3 scripts/optimize-publish-images.py <dir> [max-edge] [quality]
只在结果更小时覆盖，原图不动。
"""

import os
import sys
import tempfile

from PIL import Image


def main():
    root = os.path.abspath(sys.argv[1])
    max_edge = int(sys.argv[2]) if len(sys.argv) > 2 else 1024
    quality = int(sys.argv[3]) if len(sys.argv) > 3 else 55
    before = after = 0
    replaced = 0
    for folder, _, files in os.walk(root):
        for name in files:
            ext = os.path.splitext(name)[1].lower()
            if ext not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            path = os.path.join(folder, name)
            size = os.path.getsize(path)
            before += size
            if ext == ".png" and size < 200 * 1024:
                after += size
                continue
            handle, tmp = tempfile.mkstemp(suffix=ext, dir=folder)
            os.close(handle)
            try:
                with Image.open(path) as image:
                    width, height = image.size
                    longest = max(width, height)
                    if longest > max_edge:
                        scale = max_edge / longest
                        image = image.resize(
                            (max(1, round(width * scale)), max(1, round(height * scale))),
                            Image.LANCZOS,
                        )
                    if ext in (".jpg", ".jpeg"):
                        image.convert("RGB").save(
                            tmp, "JPEG", quality=quality, optimize=True, progressive=True
                        )
                    elif ext == ".webp":
                        image.save(tmp, "WEBP", quality=quality, method=6)
                    else:
                        if image.mode == "P":
                            image = image.convert("RGBA")
                        image.save(tmp, "PNG", optimize=True)
                new_size = os.path.getsize(tmp)
                if new_size >= size:
                    os.unlink(tmp)
                    after += size
                else:
                    os.replace(tmp, path)
                    after += new_size
                    replaced += 1
            except Exception as error:  # 坏图不阻断发布
                if os.path.exists(tmp):
                    os.unlink(tmp)
                after += size
                print("skip", path, error, file=sys.stderr)
    print(f"replaced={replaced} {before / 1048576:.1f}MB -> {after / 1048576:.1f}MB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
