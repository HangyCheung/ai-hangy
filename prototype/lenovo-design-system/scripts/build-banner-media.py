#!/usr/bin/env python3
"""真机预览 · 卡片组封面整备 —— 把本机 banner 素材库整备成站点可直接引用的封面。

来源（本机素材库，不在仓库里）：
  ~/Pictures/banner/游戏封面/   只用于游戏频道（游戏 · 精品 / 新游、秒玩 · 小游戏）
  ~/Pictures/banner/常规/       其余全部频道

为什么单独一份：真机预览的卡片组封面此前用的是 Apple 商店截图拼接（public/card-groups），
那是「详情页截图」类的素材；用户口径改为封面一律取本机 banner 素材库，游戏封面只在游戏频道出现。
组件页（#card-groups）的卡面仍走 public/card-groups，不受本脚本影响。

产出：
  public/banner/game-NN.jpg / regular-NN.jpg   16:9 居中裁切 → 1280×720，JPEG（渐进、优化）
  public/banner/SOURCES.md                     每张封面的原始文件与原始像素（可追溯）
  src/banner-covers.js                         封面清单，供 device-preview.jsx 引用（生成物，勿手改）

用法（在 prototype/lenovo-design-system 下执行）：
  python3 scripts/build-banner-media.py
  python3 scripts/build-banner-media.py --src /path/to/banner
"""

from __future__ import annotations

import argparse
import sys
from datetime import datetime, timezone
from pathlib import Path

try:
    from PIL import Image, ImageOps
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required: python3 -m pip install pillow")

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SRC = Path.home() / "Pictures" / "banner"
OUT_DIR = ROOT / "public" / "banner"
LIST_FILE = ROOT / "src" / "banner-covers.js"

# 素材库子目录 → 频道分组键（与 device-preview.jsx 的用法一一对应）。
GROUPS = [("游戏封面", "game"), ("常规", "regular")]

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}

# 卡面比例：真机里四种卡片组的封面展示区在 1.5 ~ 2.2 之间，16:9 是中间那档，
# 保证任意一种卡片上的居中裁切都不过分。宽高只在这里声明一次。
COVER_SIZE = (1280, 720)
JPEG_QUALITY = 82


def flatten(image: Image.Image) -> Image.Image:
    """带透明通道的素材压到白底上：JPEG 不留透明，直接在页面上呈现原图色彩。"""
    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        rgba = image.convert("RGBA")
        canvas = Image.new("RGB", rgba.size, (255, 255, 255))
        canvas.paste(rgba, mask=rgba.split()[-1])
        return canvas
    return image.convert("RGB")


def cover_crop(image: Image.Image, size: tuple) -> Image.Image:
    """等比铺满目标尺寸后居中裁切，等价于 CSS object-fit: cover，只是提前落成固定画布。"""
    width, height = size
    scale = max(width / image.width, height / image.height)
    resized = image.resize(
        (max(1, round(image.width * scale)), max(1, round(image.height * scale))),
        Image.LANCZOS,
    )
    left = (resized.width - width) // 2
    top = (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height))


def collect_files(folder: Path) -> list:
    if not folder.is_dir():
        sys.exit("找不到素材目录 " + str(folder) + "：banner 库缺失或路径不对")
    files = sorted(
        item
        for item in folder.iterdir()
        if item.is_file() and not item.name.startswith(".") and item.suffix.lower() in IMAGE_SUFFIXES
    )
    if not files:
        sys.exit("素材目录里没有图片 " + str(folder))
    return files


def write_sources(rows: list, source_root: Path) -> None:
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        "# banner 封面素材来源",
        "",
        "> 由 scripts/build-banner-media.py 生成于 " + stamp + "，请勿手改。",
        "> 全部素材来自本机 banner 素材库（" + str(source_root) + "），",
        "> 只作真机预览的卡片组封面用；版权归原作者所有，不得当作自有品牌或暗示背书。",
        "> 游戏封面（游戏封面/）只出现在游戏频道，常规（常规/）用于其余频道。",
        "",
        "| 站点文件 | 频道 | 原始文件 | 原始像素 | 卡片画布 |",
        "| --- | --- | --- | --- | --- |",
    ]
    for row in rows:
        lines.append(
            "| " + row["file"] + " | " + row["group"] + " | " + row["origin"]
            + " | " + row["origin_size"] + " | " + row["size"] + " |"
        )
    lines.append("")
    (OUT_DIR / "SOURCES.md").write_text("\n".join(lines), encoding="utf-8")


def write_list(lists: dict, source_root: Path) -> None:
    body = [
        "/**",
        " * 真机预览 · 卡片组封面清单",
        " *",
        " * 由 scripts/build-banner-media.py 生成，请勿手改：",
        " * 素材来自本机 banner 素材库（" + str(source_root) + "），",
        " * 原始文件名与像素见 public/banner/SOURCES.md。",
        " * game = 游戏封面（只在游戏频道）；regular = 常规（其余频道）。",
        " */",
        "export const BANNER_COVERS = {",
    ]
    for key in ("game", "regular"):
        body.append("  " + key + ": [")
        for url in lists[key]:
            body.append('    "' + url + '",')
        body.append("  ],")
    body.append("};")
    body.append("")
    LIST_FILE.write_text("\n".join(body), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="把本机 banner 素材库整备成真机预览的卡片组封面")
    parser.add_argument("--src", default=str(DEFAULT_SRC), help="banner 素材库根目录")
    args = parser.parse_args()

    source_root = Path(args.src).expanduser().resolve()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rows = []
    lists = {}

    for folder_name, key in GROUPS:
        files = collect_files(source_root / folder_name)
        urls = []
        for index, source in enumerate(files, start=1):
            file_name = key + "-" + str(index).zfill(2) + ".jpg"
            with Image.open(source) as raw:
                image = flatten(ImageOps.exif_transpose(raw))
                origin_size = str(image.width) + "×" + str(image.height)
                cover = cover_crop(image, COVER_SIZE)
            cover.save(
                OUT_DIR / file_name,
                format="JPEG",
                quality=JPEG_QUALITY,
                optimize=True,
                progressive=True,
            )
            urls.append("/banner/" + file_name)
            rows.append(
                {
                    "file": file_name,
                    "group": folder_name,
                    "origin": source.name,
                    "origin_size": origin_size,
                    "size": str(COVER_SIZE[0]) + "×" + str(COVER_SIZE[1]),
                }
            )
            print("cover  " + file_name + "  <- " + source.name)
        lists[key] = urls

    write_sources(rows, source_root)
    write_list(lists, source_root)
    print("written " + str(len(rows)) + " covers into " + str(OUT_DIR.relative_to(ROOT)))
    print("list   " + str(LIST_FILE.relative_to(ROOT)))


if __name__ == "__main__":
    main()
