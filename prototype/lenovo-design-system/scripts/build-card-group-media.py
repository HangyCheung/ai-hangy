#!/usr/bin/env python3
"""卡片组素材整备 —— 把 public/card-groups 的卡面换成 Apple 官方商店的真实素材。

背景：card-groups 的 4 张封面与 6 张卡内应用图标原本是随基线入库的第三方图
（游戏宣传画 / 活动 banner / 编辑插画 / 各家应用图标），仓库里查不到来源。
按 05-docs/device-preview-plan.md §6.2「卡片封面 = Apple 截图或图标排版」的口径，
封面统一改用 Apple 官方 API 的真实截图横向拼接，图标改用各应用官方 artwork。

输入（fetch-app-assets.mjs --meta 的产物；缺失时按提示先跑取数）：
  generated/device-preview/media/<apps|games>/<pool>-apps.json

产出：
  public/card-groups/<file>.png     就地覆盖，文件名与像素尺寸都不变，页面零改动
  public/card-groups/SOURCES.md     每张素材的 Apple 来源清单（可追溯）
  generated/card-groups-source/     下载缓存（generated/ 已 gitignore）

用法（在 prototype/lenovo-design-system 下执行）：
  python3 scripts/build-card-group-media.py
  python3 scripts/build-card-group-media.py --force    # 忽略缓存重新下载
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Pillow is required: python3 -m pip install pillow")

ROOT = Path(__file__).resolve().parent.parent
MEDIA_DIR = ROOT / "generated" / "device-preview" / "media"
CACHE_DIR = ROOT / "generated" / "card-groups-source"
OUT_DIR = ROOT / "public" / "card-groups"
USER_AGENT = "lenovo-card-group-assets/1.0"

# Apple 图床按 URL 末段的尺寸令牌出图；这里一律取高清（远超卡面显示尺寸）。
SHOT_TOKEN = "1290x2796bb.png"
ICON_TOKEN = "1024x1024bb.png"

# 封面：(输出文件, 池, 应用名关键字, 取第几张手机截图, 画布尺寸)
# 画布尺寸与既有文件一致，只换内容不换规格。
COVERS = [
    ("immersive-bg.png", "games", "三角洲行动", [1, 2, 3], (1920, 1080)),
    ("regular-bg.png", "apps", "爱奇艺", [1, 2, 3], (1170, 650)),
    ("editor-single-bg.png", "apps", "MIX滤镜大师", [1, 2, 3], (736, 414)),
    ("editor-multi-bg.png", "apps", "Colorful Widget", [1, 2], (736, 712)),
]

# 卡内应用图标：(输出文件, 池, 应用名关键字, 画布尺寸)
ICONS = [
    ("immersive-app.png", "games", "三角洲行动", (512, 512)),
    ("regular-app.png", "apps", "爱奇艺", (480, 468)),
    ("editor-app-1.png", "apps", "淘宝特价版", (256, 256)),
    ("editor-app-2.png", "apps", "京东特价版", (480, 480)),
    ("editor-app-3.png", "apps", "天天基金", (480, 480)),
    ("editor-app-4.png", "apps", "Colorful Widget", (480, 480)),
]

POOL_HINT = {"apps": 52, "games": 20}


def load_pool(pool: str) -> list:
    file = MEDIA_DIR / pool / (pool + "-apps.json")
    if not file.exists():
        sys.exit(
            "缺少 " + str(file.relative_to(ROOT)) + "，先运行取数：\n"
            "  node scripts/fetch-app-assets.mjs --count " + str(POOL_HINT.get(pool, 20))
            + " --kind " + pool + " --meta --out generated/device-preview/media/" + pool
        )
    return json.loads(file.read_text(encoding="utf-8"))["apps"]


def find_app(records: list, key: str) -> dict:
    hits = [record for record in records if key in record.get("name", "")]
    if not hits:
        sys.exit("Apple 池里找不到应用「" + key + "」，不静默跳过：请确认取数是否完成")
    exact = [record for record in hits if record.get("name") == key]
    return (exact or hits)[0]


def with_size(url: str, token: str) -> str:
    """替换 Apple 图床 URL 末尾的尺寸令牌，取更高清的一版。"""
    head, _, _tail = url.rpartition("/")
    if not head:
        sys.exit("意外的 Apple 图片地址（没有尺寸段）：" + url)
    return head + "/" + token


def download(url: str, file: Path, force: bool = False) -> Path:
    if file.exists() and file.stat().st_size and not force:
        return file
    file.parent.mkdir(parents=True, exist_ok=True)
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    last_error = None
    for _attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                file.write_bytes(response.read())
            return file
        except Exception as error:  # noqa: BLE001 - 网络异常统一重试
            last_error = error
    sys.exit("下载失败 " + url + "：" + str(last_error))


def artwork_url(app_id: str) -> str:
    url = "https://itunes.apple.com/lookup?id=" + str(app_id) + "&country=cn"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=60) as response:
        payload = json.loads(response.read().decode("utf-8"))
    results = payload.get("results") or []
    if not results or not results[0].get("artworkUrl512"):
        sys.exit("Apple lookup 查不到应用 " + str(app_id) + " 的官方图标")
    return results[0]["artworkUrl512"]


def cover_tile(image, width: int, height: int):
    """等比放大到完整覆盖 width×height，再居中裁剪（等价于 CSS object-fit: cover）。"""
    scale = max(width / image.width, height / image.height)
    resized = image.resize(
        (max(1, round(image.width * scale)), max(1, round(image.height * scale))),
        Image.LANCZOS,
    )
    left = (resized.width - width) // 2
    top = (resized.height - height) // 2
    return resized.crop((left, top, left + width, top + height))


def build_strip(images: list, size: tuple):
    """横向无缝拼接若干张竖版截图，整体裁到卡面尺寸。"""
    width, height = size
    canvas = Image.new("RGB", size)
    count = len(images)
    x = 0
    for index, image in enumerate(images):
        tile_width = width // count if index < count - 1 else width - x
        canvas.paste(cover_tile(image, tile_width, height), (x, 0))
        x += tile_width
    return canvas


def write_sources(rows: list) -> None:
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        "# card-groups 素材来源",
        "",
        "> 由 scripts/build-card-group-media.py 生成于 " + stamp + "，请勿手改。",
        "> 全部素材来自 Apple 官方商店 API（itunes.apple.com），只作 demo 演示用，",
        "> 图标与截图版权归各开发者所有，不得当作自有品牌或暗示背书。",
        "",
        "| 文件 | 类型 | 应用 | Apple appId | 素材 |",
        "| --- | --- | --- | --- | --- |",
    ]
    for row in rows:
        sources = "<br>".join(row["sources"])
        lines.append(
            "| " + row["file"] + " | " + row["kind"] + " | " + row["name"]
            + " | " + str(row["app_id"]) + " | " + sources + " |"
        )
    lines.append("")
    (OUT_DIR / "SOURCES.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description="把 card-groups 卡面换成 Apple 官方素材")
    parser.add_argument("--force", action="store_true", help="忽略缓存重新下载")
    args = parser.parse_args()

    pools = {}
    for pool in sorted({item[1] for item in COVERS} | {item[1] for item in ICONS}):
        pools[pool] = load_pool(pool)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    rows = []

    for file_name, pool, key, shot_indexes, size in COVERS:
        record = find_app(pools[pool], key)
        urls = (record.get("screenshots") or {}).get("phone") or []
        images = []
        sources = []
        for index in shot_indexes:
            if index > len(urls):
                sys.exit(record["name"] + " 只有 " + str(len(urls)) + " 张手机截图，取不到第 " + str(index) + " 张")
            url = with_size(urls[index - 1], SHOT_TOKEN)
            cached = download(url, CACHE_DIR / (str(record["appId"]) + "-phone-" + str(index) + ".png"), args.force)
            images.append(Image.open(cached).convert("RGB"))
            sources.append(url)
        build_strip(images, size).save(OUT_DIR / file_name, format="PNG", optimize=True)
        rows.append(
            {
                "file": file_name,
                "kind": "截图拼接 " + str(len(images)) + " 张 → " + str(size[0]) + "×" + str(size[1]),
                "name": record["name"],
                "app_id": record["appId"],
                "sources": sources,
            }
        )
        print("cover  " + file_name + "  <- " + record["name"] + " " + str(shot_indexes))

    for file_name, pool, key, size in ICONS:
        record = find_app(pools[pool], key)
        url = with_size(artwork_url(record["appId"]), ICON_TOKEN)
        cached = download(url, CACHE_DIR / (str(record["appId"]) + "-icon.png"), args.force)
        cover_tile(Image.open(cached).convert("RGB"), size[0], size[1]).save(
            OUT_DIR / file_name, format="PNG", optimize=True
        )
        rows.append(
            {
                "file": file_name,
                "kind": "应用图标 → " + str(size[0]) + "×" + str(size[1]),
                "name": record["name"],
                "app_id": record["appId"],
                "sources": [url],
            }
        )
        print("icon   " + file_name + "  <- " + record["name"])

    write_sources(rows)
    print("written " + str(len(rows)) + " files into " + str(OUT_DIR.relative_to(ROOT)))


if __name__ == "__main__":
    main()
