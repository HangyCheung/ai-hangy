#!/usr/bin/env python3
"""发布包字体子集化。

问题：band-demo 的 HYQiHei 是完整字库（两份共 9MB），发布包放不下；而站点
public/fonts 里的是「按站点字符串裁切」的子集，直接拿来替换 band-demo 会缺字，
中文会掉回 PingFang，看起来「字体不对」。

做法：按发布包真正会渲染的文本重新裁切——取 band-demo 产物 JS、站点产物 JS 与
真机预览数据 JSON 里出现过的全部字符，用完整字库生成子集，再原地替换发布目录里
同名（带 hash）的字体文件。

用法：
  python3 scripts/subset-publish-fonts.py <publish-dir>
"""

import glob
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont


PROJECT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SOURCES = [
    os.path.join(PROJECT, "band-demo/src/assets/fonts/HYQiHei-55S-7.woff2"),
    os.path.join(PROJECT, "band-demo/src/assets/fonts/HYQiHei-70S-10.woff2"),
]

# 发布目录里对应字重文件的匹配规则（按 hash 文件名里的字重前缀）。
TARGET_PATTERNS = {
    "HYQiHei-55S-7": "band-demo/assets/HYQiHei-55S-7-*.woff2",
    "HYQiHei-70S-10": "band-demo/assets/HYQiHei-70S-10-*.woff2",
}


def collect_chars(root):
    chars = set()
    patterns = [
        "band-demo/assets/*.js",
        "band-demo/assets/*.css",
        "assets/*.js",
        "assets/*.css",
        "generated/device-preview/data/*.json",
    ]
    for pattern in patterns:
        for path in glob.glob(os.path.join(root, pattern)):
            with open(path, encoding="utf-8", errors="ignore") as handle:
                chars |= set(handle.read())
    return chars


def main():
    if len(sys.argv) < 2:
        print("usage: subset-publish-fonts.py <publish-dir>", file=sys.stderr)
        return 1
    root = os.path.abspath(sys.argv[1])
    chars = {ch for ch in collect_chars(root) if ch.isprintable() and ch != " "}
    # 常用符号与数字兜底，避免数据里没出现但界面会用到的字符缺字。
    chars |= set("0123456789.,:;%+-()[]{}<>/\\|·…—–‘’“”「」【】《》<>ABCXYZabcxyz")
    unicodes = sorted({ord(ch) for ch in chars})
    print("charset", len(unicodes))

    for source in SOURCES:
        key = os.path.basename(source).replace(".woff2", "")
        targets = glob.glob(os.path.join(root, TARGET_PATTERNS[key]))
        if not targets:
            print("skip (no target):", key, file=sys.stderr)
            continue
        options = subset.Options()
        options.flavor = "woff2"
        options.desubroutinize = True
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        options.notdef_outline = True
        font = TTFont(source)
        subsetter = subset.Subsetter(options=options)
        subsetter.populate(unicodes=unicodes)
        subsetter.subset(font)
        for target in targets:
            font.save(target)
            print("subset", os.path.relpath(target, root), os.path.getsize(target))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
