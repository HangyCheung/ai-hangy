#!/usr/bin/env python3
"""从 1280×720 的常规封面裁出沉浸式详情横屏头图（2560×540 / 4.74:1）。

横屏头图显示框 1280×270，素材母版 2560×540（2x）。源图是 16:9，
直接居中裁到 4.74:1 只剩中间 37.5%，构图容易切坏；这里按「避开上下 1/4、
优先保留中间」的口径裁切，并把结果存到 public/immersive/landscape/。

用法：/usr/bin/python3 scripts/build-immersive-landscape-heroes.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, "public", "banner")
OUT_DIR = os.path.join(ROOT, "public", "immersive", "landscape")

TARGET_W, TARGET_H = 2560, 540
TARGET_RATIO = TARGET_W / TARGET_H

# 只处理常规封面；游戏封面留给游戏频道，头图池按应用取。
def source_files():
    names = sorted(n for n in os.listdir(SRC_DIR)
                   if n.startswith("regular-") and n.endswith(".jpg"))
    return [os.path.join(SRC_DIR, n) for n in names]


def center_crop_to_ratio(image, ratio):
    width, height = image.size
    if width / height > ratio:
        # 太宽：左右裁
        new_w = int(round(height * ratio))
        left = (width - new_w) // 2
        return image.crop((left, 0, left + new_w, height))
    # 太高：上下裁（居中）
    new_h = int(round(width / ratio))
    top = (height - new_h) // 2
    return image.crop((0, top, width, top + new_h))


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    files = source_files()
    if not files:
        raise SystemExit("没有找到 public/banner/regular-*.jpg")
    made = []
    for path in files:
        image = Image.open(path).convert("RGB")
        cropped = center_crop_to_ratio(image, TARGET_RATIO)
        # 统一升采样到设计母版 2560×540，保证所有横屏素材同尺寸。
        final = cropped.resize((TARGET_W, TARGET_H), Image.LANCZOS)
        name = os.path.basename(path).replace(".jpg", ".jpg")
        out = os.path.join(OUT_DIR, name)
        final.save(out, "JPEG", quality=88, optimize=True)
        made.append(out)
    print(f"生成 {len(made)} 张横屏头图 → {OUT_DIR}")
    for p in made[:5]:
        print(" ", os.path.basename(p))


if __name__ == "__main__":
    main()
