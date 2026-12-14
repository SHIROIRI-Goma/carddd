#!/usr/bin/env python3
"""
コード用書体 Soup Code の作り方（DESIGN.md §3）。

PlemolJP の Regular / Bold（v3.1.0 の PlemolJP/ フォルダ）から必要な字だけを残し、woff2 にして
src/design/fonts/ へ置く。OFL の予約フォント名（PlemolJP）を守るため、内部の名前は Soup Code に付け替える。

  python3 scripts/subset-code-font.py <PlemolJP-Regular.ttf> <PlemolJP-Bold.ttf>

必要: pip install fonttools brotli
"""
import sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

RANGES = [
    (0x0020, 0x007E), (0x00A0, 0x017F), (0x2000, 0x206F), (0x2190, 0x21FF),
    (0x2500, 0x257F), (0x25A0, 0x25FF), (0x3000, 0x303F), (0x3040, 0x30FF),
    (0x31F0, 0x31FF), (0xFF00, 0xFFEF),
]
FAMILY = 'Soup Code'
OUT = Path(__file__).resolve().parent.parent / 'src' / 'design' / 'fonts'


def build(src: str, weight: int, style: str) -> None:
    opts = subset.Options()
    opts.layout_features = ['*']
    opts.hinting = False
    opts.desubroutinize = True
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    opts.flavor = 'woff2'
    font = TTFont(src)
    sub = subset.Subsetter(opts)
    sub.populate(unicodes=[c for a, b in RANGES for c in range(a, b + 1)])
    sub.subset(font)
    # 予約フォント名を使わないよう、名前を付け替える（著作権表示 nameID 0 とライセンス 13/14 は残す）
    for rec in list(font['name'].names):
        if rec.nameID in (1, 16):
            rec.string = FAMILY
        elif rec.nameID in (2, 17):
            rec.string = style
        elif rec.nameID in (3, 4, 6, 21, 22, 25):
            font['name'].removeNames(nameID=rec.nameID, platformID=rec.platformID, platEncID=rec.platEncID, langID=rec.langID)
    for pid, eid, lid in {(r.platformID, r.platEncID, r.langID) for r in font['name'].names}:
        font['name'].setName(f'{FAMILY} {style}', 4, pid, eid, lid)
        font['name'].setName(f'{FAMILY.replace(" ", "")}-{style}', 6, pid, eid, lid)
        font['name'].setName(f'{FAMILY} {style} (subset of PlemolJP)', 3, pid, eid, lid)
    OUT.mkdir(parents=True, exist_ok=True)
    dest = OUT / f'soup-code-{weight}.woff2'
    font.flavor = 'woff2'
    font.save(dest)
    print(dest, dest.stat().st_size, 'bytes')


if __name__ == '__main__':
    reg, bold = sys.argv[1:3]
    build(reg, 400, 'Regular')
    build(bold, 700, 'Bold')
