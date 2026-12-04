#!/usr/bin/env python3
"""交付包图片压缩：原地缩小过大的位图，保留原格式与文件名。

用法：
  python3 scripts/compress-preview-assets.py --root output/联想Android3.0-真机预览 --json

规则：
  - 最长边超过 --max-edge（默认 1280）时等比缩小，不放大；
  - JPEG 质量 80；应用截图（media/shots/）质量 72；
  - PNG 保留格式、optimize=True；WebP 质量 80；
  - 只在结果更小时覆盖原文件，否则保留原图。
"""

import argparse
import json
import os
import sys
import tempfile

from PIL import Image

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


def is_shot(path: str) -> bool:
    return "media/shots" in path.replace(os.sep, "/")


def compress_one(path: str, max_edge: int) -> dict:
    before = os.path.getsize(path)
    ext = os.path.splitext(path)[1].lower()
    resized = False
    handle, temp_path = tempfile.mkstemp(suffix=ext, dir=os.path.dirname(path))
    os.close(handle)
    try:
        with Image.open(path) as image:
            width, height = image.size
            longest = max(width, height)
            if longest > max_edge:
                scale = max_edge / longest
                size = (max(1, round(width * scale)), max(1, round(height * scale)))
                image = image.resize(size, Image.LANCZOS)
                resized = True

            if ext in (".jpg", ".jpeg"):
                if image.mode not in ("RGB", "L"):
                    image = image.convert("RGB")
                quality = 72 if is_shot(path) else 80
                image.save(temp_path, "JPEG", quality=quality, optimize=True, progressive=True)
            elif ext == ".png":
                image.save(temp_path, "PNG", optimize=True)
            elif ext == ".webp":
                if image.mode not in ("RGB", "RGBA"):
                    image = image.convert("RGBA")
                image.save(temp_path, "WEBP", quality=80, method=6)
            else:
                os.unlink(temp_path)
                return {"path": path, "before": before, "after": before, "kept": True, "resized": False}
    except Exception as error:  # 坏图不阻断交付，保留原文件并报出来
        if os.path.exists(temp_path):
            os.unlink(temp_path)
        return {
            "path": path,
            "before": before,
            "after": before,
            "kept": True,
            "resized": False,
            "error": str(error),
        }

    after = os.path.getsize(temp_path)
    if after >= before:
        # 压缩后反而变大：交付包不值得，保留原图体积统计
        os.unlink(temp_path)
        return {"path": path, "before": before, "after": before, "kept": True, "resized": resized, "noGain": True}
    os.replace(temp_path, path)
    return {"path": path, "before": before, "after": after, "kept": False, "resized": resized}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", required=True)
    parser.add_argument("--max-edge", type=int, default=1280)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    root = os.path.abspath(args.root)
    if not os.path.isdir(root):
        print(f"目录不存在：{root}", file=sys.stderr)
        return 1

    results = []
    for directory, _, files in os.walk(root):
        for name in files:
            if os.path.splitext(name)[1].lower() not in IMAGE_EXTENSIONS:
                continue
            results.append(compress_one(os.path.join(directory, name), args.max_edge))

    summary = {
        "files": len(results),
        "resized": sum(1 for item in results if item.get("resized") and not item.get("kept")),
        "kept": sum(1 for item in results if item.get("kept")),
        "before": sum(item["before"] for item in results),
        "after": sum(item["after"] for item in results),
    }
    errors = [item for item in results if item.get("error")]
    if errors:
        summary["errors"] = errors

    if args.json:
        print(json.dumps(summary, ensure_ascii=False))
    else:
        print(
            f"{summary['files']} 张图片：{summary['resized']} 张重采样，"
            f"{summary['kept']} 张保留，"
            f"{summary['before'] / 1048576:.1f}MB → {summary['after'] / 1048576:.1f}MB"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
