# トップのゲーム絵 thumbs/<id>.svg を作る。札は cards/・hanafuda/ の SVG を中身ごと埋め込む（<img> で読むと外の画像は出ないため）
# 使い方: python thumbs/make.py   （repo の一番上で）
import re, math, pathlib

R = pathlib.Path(__file__).resolve().parent.parent
W, H = 800, 600
CW, CH = 240, 336  # cards/ の札の大きさ


def symbol(path, name):
    s = (R / path).read_text(encoding='utf-8')
    vb = re.search(r'viewBox="([^"]+)"', s).group(1)
    body = re.sub(r'^.*?<svg[^>]*>|</svg>\s*$', '', s, flags=re.S)
    body = re.sub(r'<\?xml.*?\?>|<!--.*?-->', '', body, flags=re.S)
    p = f'c{name}_'  # 花札は id・class が札ごとに同じなので名前を替える
    body = re.sub(r'\bid="([^"]+)"', lambda m: f'id="{p}{m[1]}"', body)
    body = re.sub(r'#([A-Za-z_][\w-]*)\)', lambda m: f'#{p}{m[1]})', body)
    body = re.sub(r'href="#([^"]+)"', lambda m: f'href="#{p}{m[1]}"', body)
    body = re.sub(r'\.(st\d+)\b', lambda m: f'.{p}{m[1]}', body)
    body = re.sub(r'class="([^"]+)"', lambda m: 'class="' + ' '.join(p + c for c in m[1].split()) + '"', body)
    return f'<symbol id="c{name}" viewBox="{vb}">{body}</symbol>'


def card(name, cx, cy, w, rot=0, h=None):
    h = h or w * CH / CW
    return (f'<g transform="translate({cx:.1f} {cy:.1f}) rotate({rot:.1f})" filter="url(#sh)">'
            f'<use href="#c{name}" x="{-w/2:.1f}" y="{-h/2:.1f}" width="{w:.1f}" height="{h:.1f}"/></g>')


def back(cx, cy, w, rot=0):  # common.css の .bk と同じ色
    h = w * 1.42
    return (f'<g transform="translate({cx:.1f} {cy:.1f}) rotate({rot:.1f})" filter="url(#sh)">'
            f'<rect x="{-w/2:.1f}" y="{-h/2:.1f}" width="{w:.1f}" height="{h:.1f}" rx="10" fill="#fff"/>'
            f'<rect x="{-w/2+5:.1f}" y="{-h/2+5:.1f}" width="{w-10:.1f}" height="{h-10:.1f}" rx="7" fill="#244a86"/>'
            f'<rect x="{-w/2+12:.1f}" y="{-h/2+12:.1f}" width="{w-24:.1f}" height="{h-24:.1f}" rx="5" fill="none" stroke="#ffffff66" stroke-width="2"/></g>')


def fan(names, cx, cy, w, r, step, h=None):
    n = len(names)
    out = []
    for i, nm in enumerate(names):
        a = (i - (n - 1) / 2) * step
        x = cx + r * math.sin(math.radians(a))
        y = cy + r - r * math.cos(math.radians(a))
        out.append(card(nm, x, y, w, a, h))
    return ''.join(out)


def chips(cx, cy, n, col, edge='#fff'):  # 上から見たチップの山
    out = []
    for i in range(n):
        y = cy - i * 9
        out.append(f'<ellipse cx="{cx}" cy="{y+5}" rx="46" ry="17" fill="#0006"/>' if i == 0 else '')
        out.append(f'<path d="M{cx-46} {y} v9 a46 17 0 0 0 92 0 v-9 z" fill="{col}" stroke="#0004"/>'
                   f'<path d="M{cx-30} {y+12} v8 M{cx} {y+17} v8 M{cx+30} {y+12} v8" stroke="{edge}" stroke-width="7"/>')
    y = cy - (n - 1) * 9
    out.append(f'<ellipse cx="{cx}" cy="{y}" rx="46" ry="17" fill="{col}" stroke="#0004"/>'
               f'<ellipse cx="{cx}" cy="{y}" rx="46" ry="17" fill="none" stroke="{edge}" stroke-width="7" stroke-dasharray="12 12.9"/>'
               f'<ellipse cx="{cx}" cy="{y}" rx="27" ry="10" fill="none" stroke="#fff8" stroke-width="2"/>')
    return ''.join(out)


# 地主の王冠：cards/KD.svg（K の札）に描かれている王冠をそのまま大きくする
_kd = (R / 'cards/KD.svg').read_text(encoding='utf-8')
CROWN = ('<g transform="translate(400 132) scale(1.45) translate(-148 -160)" filter="url(#sh)">'
         + ''.join(re.findall(r'<path d="M100 196.*?/>|<rect x="98".*?/>|<circle cx="(?:90|148|206)".*?/>|<circle cx="1[27]\d" cy="200".*?/>', _kd)) + '</g>')
assert CROWN.count('<') == 10, CROWN

# 革命：卓の左右で回る2本の矢印（強さが逆になる）
def arc(a0, a1, rx=372, ry=236, cx=400, cy=300):
    pt = lambda a: (cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a)))
    (x0, y0), (x1, y1), (x2, y2) = pt(a0), pt(a1), pt(a1 + (8 if a1 > a0 else -8))
    nx, ny = (y2 - y1) * .9, -(x2 - x1) * .9  # 矢じりの幅
    return (f'<path d="M{x0:.0f} {y0:.0f} A{rx} {ry} 0 0 1 {x1:.0f} {y1:.0f}" fill="none" stroke="#ffd34d" stroke-width="18" stroke-linecap="round"/>'
            f'<path d="M{x1+nx:.0f} {y1+ny:.0f} L{x2+(x2-x1)*1.4:.0f} {y2+(y2-y1)*1.4:.0f} L{x1-nx:.0f} {y1-ny:.0f} Z" fill="#ffd34d"/>')
SPIN = '<g filter="url(#sh)">' + arc(-40, 22) + arc(140, 202) + '</g>'

SCENES = {
    'ddz': CROWN + fan(['3S', '4H', '5C', '6D', '7S', '2H', '1J'], 400, 318, 160, 560, 10),
    'daifugo': card('2S', 280, 212, 116, 168) + card('1J', 400, 196, 116, 180) + card('2H', 520, 212, 116, 192)
                + fan(['3S', '3H', '3C', '3D'], 400, 410, 150, 620, 11) + SPIN,
    'poker': chips(120, 500, 7, '#d8322a') + chips(680, 500, 5, '#2f8fd8') + chips(204, 548, 3, '#222b3a', '#ffd34d') + chips(600, 552, 2, '#2a8a45')
              + ''.join(card(n, 400 + (i - 2) * 134, 236, 124) for i, n in enumerate(['AH', 'KD', '7S', '7C', 'QH']))
              + card('AS', 346, 470, 150, -9) + card('AD', 454, 474, 150, 9),
    'hanafuda': fan(['01h', '03h', '08h', '11h', '12h'], 400, 250, 172, 700, 10, 282),
}

for gid, scene in SCENES.items():
    names = re.findall(r'href="#c(\w+)"', scene)
    folder = 'hanafuda' if gid == 'hanafuda' else 'cards'
    try:
        syms = ''.join(symbol(f'{folder}/{n}.svg', n) for n in dict.fromkeys(names))
    except FileNotFoundError as e:
        print('skip', gid, e.filename)
        continue
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
           '<defs><radialGradient id="bg" cx="50%" cy="42%" r="75%" gradientTransform="translate(.5 .42) scale(1.2 .85) translate(-.5 -.42)">'
           '<stop offset="0" stop-color="#2a74b4"/><stop offset=".4" stop-color="#1d5a93"/><stop offset=".72" stop-color="#123e6a"/><stop offset="1" stop-color="#0a2140"/></radialGradient>'
           '<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#000" flood-opacity=".45"/></filter>'
           + syms + '</defs>'
           f'<rect width="{W}" height="{H}" fill="url(#bg)"/>'
           f'<ellipse cx="400" cy="{H*0.395:.0f}" rx="368" ry="{H*0.305:.0f}" fill="none" stroke="#ffffff22" stroke-width="4"/>'
           + scene + '</svg>')
    (R / 'thumbs' / f'{gid}.svg').write_text(svg, encoding='utf-8')
    print(gid, len(svg.encode()) // 1024, 'KB')
