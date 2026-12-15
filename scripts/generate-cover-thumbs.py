#!/usr/bin/env python3
"""
为文章封面生成多尺寸 WebP 缩略图。

从本地 upyun 备份读取原始封面，按 288/576/800 三档宽度输出 WebP，
放到 docs/public/thumbs/ 下，供前端 srcset 使用。

用法：
    python scripts/generate-cover-thumbs.py

可选环境变量：
    UP_BACKUP   本地 upyun 备份目录（默认取同级工作区路径）
"""
import os
import re
import glob
import sys
from PIL import Image

# 路径配置
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, "docs")
DEFAULT_BACKUP = r"C:/Users/zhengdayong/WorkBuddy/2026-12-14-22-45-25/upyun_backup"
BACKUP = os.environ.get("UP_BACKUP", DEFAULT_BACKUP)
OUT_DIR = os.path.join(DOCS, "public", "thumbs")

# 输出档位（宽度 px）
WIDTHS = (288, 576, 800)
QUALITY = 80
DOMAIN = "https://upyun.afunny.top/"


def collect_covers():
    """扫描所有 md 文件的 cover 字段，返回去域名后的相对路径集合。"""
    covers = set()
    for md in glob.glob(os.path.join(DOCS, "*.md")):
        with open(md, encoding="utf-8") as f:
            for line in f:
                m = re.match(r"^cover:\s*(.+)", line)
                if not m:
                    continue
                url = m.group(1).strip().strip('"\'')
                if url.startswith(DOMAIN):
                    covers.add(url[len(DOMAIN):])
    # 组件里的兜底封面
    covers.add("202501102304223.png")
    return sorted(covers)


def thumb_rel(rel_path, width):
    """由封面相对路径生成缩略图相对路径：xxx.jpg -> xxx_288.webp"""
    stem = os.path.splitext(rel_path)[0]
    return f"{stem}_{width}.webp"


def main():
    if not os.path.isdir(BACKUP):
        print(f"[错误] 本地备份目录不存在: {BACKUP}")
        sys.exit(1)

    covers = collect_covers()
    print(f"待处理封面: {len(covers)} 张")

    generated = 0
    missing = []
    total_src = 0
    total_out = 0

    for rel in covers:
        src = os.path.join(BACKUP, rel.replace("/", os.sep))
        if not os.path.isfile(src):
            missing.append(rel)
            continue
        total_src += os.path.getsize(src)

        with Image.open(src) as im:
            im = im.convert("RGB")  # WebP 不支持部分模式，统一转 RGB
            orig_w, orig_h = im.size
            for width in WIDTHS:
                # 原图比目标窄时用原宽，避免放大模糊
                target_w = min(width, orig_w)
                target_h = round(orig_h * target_w / orig_w)
                resized = im.resize((target_w, target_h), Image.LANCZOS)

                out_rel = thumb_rel(rel, width)
                out_path = os.path.join(OUT_DIR, out_rel.replace("/", os.sep))
                os.makedirs(os.path.dirname(out_path), exist_ok=True)
                resized.save(out_path, "WEBP", quality=QUALITY, method=6)
                total_out += os.path.getsize(out_path)
                generated += 1

    print(f"生成缩略图: {generated} 个文件")
    print(f"原始体积合计: {total_src / 1024 / 1024:.2f} MB")
    print(f"缩略图合计(三档): {total_out / 1024 / 1024:.2f} MB")
    if missing:
        print(f"[警告] {len(missing)} 张封面在本地备份中未找到:")
        for m in missing:
            print("  -", m)


if __name__ == "__main__":
    main()
