#!/usr/bin/env python3
"""
按博客实际使用的字符生成霞鹜文楷精简字体子集。

新增文章后如果引入了新汉字，需要重跑此脚本，否则新字会回退到系统字体。
输出：docs/public/fonts/lxgwwenkai-regular-subset.woff2

用法：
    pip install fonttools brotli
    python scripts/generate-font-subset.py

源字体缓存在 .fontsrc/ 下（约 19MB，不纳入版本控制），首次运行会自动下载。
下载失败时可手动把 LXGWWenKai-Regular.ttf 放到 .fontsrc/ 后重跑。
"""
import os
import glob
import string
import shutil
import subprocess
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC_DIR = os.path.join(ROOT, ".fontsrc")
SRC_FONT = os.path.join(SRC_DIR, "LXGWWenKai-Regular.ttf")
OUT = os.path.join(ROOT, "docs", "public", "fonts", "lxgwwenkai-regular-subset.woff2")
CHARFILE = os.path.join(SRC_DIR, "chars.txt")

# 源字体下载地址（GitHub 直连不通时走镜像）
FONT_URLS = [
    "https://github.com/lxgw/LxgwWenKai/releases/download/v1.510/LXGWWenKai-Regular.ttf",
    "https://ghproxy.net/https://github.com/lxgw/LxgwWenKai/releases/download/v1.510/LXGWWenKai-Regular.ttf",
]


def ensure_font():
    if os.path.isfile(SRC_FONT):
        print(f"源字体已缓存: {SRC_FONT}")
        return True
    os.makedirs(SRC_DIR, exist_ok=True)
    for url in FONT_URLS:
        print(f"下载源字体: {url}")
        try:
            # 30 秒超时，直连不通时尽快切到镜像
            with urllib.request.urlopen(url, timeout=30) as resp, open(SRC_FONT, "wb") as out:
                shutil.copyfileobj(resp, out)
            if os.path.getsize(SRC_FONT) > 1024 * 1024:
                print(f"下载成功: {os.path.getsize(SRC_FONT) / 1024 / 1024:.0f} MB")
                return True
        except Exception as e:
            print(f"  失败: {e}")
            if os.path.exists(SRC_FONT):
                os.remove(SRC_FONT)
    print("[错误] 源字体下载失败，请手动下载 LXGWWenKai-Regular.ttf 放到 .fontsrc/ 后重跑")
    return False


def collect_chars():
    chars = set()
    patterns = [
        "docs/**/*.md", "docs/**/*.vue", "docs/**/*.ts", "docs/**/*.css",
    ]
    for pattern in patterns:
        for f in glob.glob(os.path.join(ROOT, pattern), recursive=True):
            if "/dist/" in f.replace("\\", "/") or "/.temp/" in f.replace("\\", "/"):
                continue
            try:
                with open(f, encoding="utf-8") as fh:
                    chars.update(fh.read())
            except Exception:
                pass
    chars.update(string.printable)
    return "".join(sorted(chars))


def main():
    # 依赖检查
    try:
        import fontTools  # noqa: F401
    except ImportError:
        print("[错误] 缺少 fonttools，请先运行: pip install fonttools brotli")
        return

    if not ensure_font():
        return

    text = collect_chars()
    with open(CHARFILE, "w", encoding="utf-8") as f:
        f.write(text)
    print(f"字符集: {len(text)} 个字符")

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    r = subprocess.run(
        ["python", "-m", "fontTools.subset", SRC_FONT,
         f"--text-file={CHARFILE}", "--flavor=woff2", "--layout-features=*",
         f"--output-file={OUT}"],
        capture_output=True, text=True,
    )
    if r.returncode != 0:
        print("[错误] 子集生成失败:", r.stderr[-1500:])
        return
    print(f"生成成功: {OUT}  ({os.path.getsize(OUT) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
