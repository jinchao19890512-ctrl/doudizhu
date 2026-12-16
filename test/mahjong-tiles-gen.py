# 麻雀牌の絵（表）を作る。300x400。小さく見ても分かるよう、太い線・少ない色・大きい模様
# 使い方: python gen.py <出力フォルダ>
import sys, os, math
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
NAVY, RED, GRN, BLU = '#132a5e', '#e0343c', '#109257', '#2264d0'
SERIF = "'Hiragino Sans','Hiragino Kaku Gothic ProN','Yu Gothic','YuGothic','Noto Sans CJK JP','Noto Sans JP',Meiryo,sans-serif"
# 絵は表の面（下の厚みを除いた所）に収める
def svg(body, raw=False):
    if not raw: body = f'<g transform="translate(15,4) scale(.9)">{body}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400">{body}</svg>\n'
MIN = "'Hiragino Mincho ProN','Yu Mincho','YuMincho','Noto Serif CJK JP','Noto Serif JP','Source Han Serif JP','MS PMincho',serif"
# 字は明朝寄りで、線の間の白が残る太さ（本人「太すぎて風牌がつぶれる」）
def txt(s, x, y, size, col, w=700, sw=2): return f'<text x="{x}" y="{y}" font-family="{MIN}" font-size="{size}" font-weight="{w}" fill="{col}" stroke="{col}" stroke-width="{sw}" stroke-linejoin="round" text-anchor="middle" dominant-baseline="central">{s}</text>'
def save(n, b, raw=False): open(os.path.join(OUT, n + '.svg'), 'w', encoding='utf-8').write(svg(b, raw))

# 表の地：白い面＋下に裏の青（闘地主 .bk と同じ #244a86）の厚み。濃紺の卓の上で牌が立って見える
save('Front', '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef1f6"/></linearGradient></defs>'
     '<rect x="0" y="0" width="300" height="400" rx="34" fill="#244a86"/><rect x="0" y="0" width="300" height="368" rx="34" fill="url(#g)"/>'
     '<rect x="3" y="3" width="294" height="362" rx="32" fill="none" stroke="#fff" stroke-width="6" opacity=".9"/>', raw=True)
save('Blank', '')

# 萬子：上に漢数字（紺）、下に萬（赤）
KN = '一二三四五六七八九'
for i in range(9):
    b = txt(KN[i], 150, 125, 165, NAVY, sw=5) + txt('萬', 150, 295, 118, RED, sw=1)
    save(f'Man{i+1}', b)
    if i == 4: save('Man5-Dora', txt('五', 150, 125, 165, RED, sw=5) + txt('萬', 150, 295, 118, RED, sw=1))

# 筒子：輪（外の色の輪＋白＋中の点）
def pin(x, y, r, c):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/><circle cx="{x}" cy="{y}" r="{r*.66:.1f}" fill="#fff"/>'
            f'<circle cx="{x}" cy="{y}" r="{r*.50:.1f}" fill="{c}"/>')
P = {
 2: [(150, 115, BLU), (150, 285, GRN)],
 3: [(80, 90, BLU), (150, 200, RED), (220, 310, GRN)],
 4: [(90, 115, BLU), (210, 115, GRN), (90, 285, GRN), (210, 285, BLU)],
 5: [(85, 100, BLU), (215, 100, GRN), (150, 200, RED), (85, 300, GRN), (215, 300, BLU)],
 6: [(95, 80, GRN), (205, 80, GRN), (95, 210, RED), (205, 210, RED), (95, 320, RED), (205, 320, RED)],
 7: [(70, 70, GRN), (150, 110, GRN), (230, 150, GRN), (100, 245, RED), (200, 245, RED), (100, 335, RED), (200, 335, RED)],
 8: [(100, 62, BLU), (200, 62, BLU), (100, 154, BLU), (200, 154, BLU), (100, 246, BLU), (200, 246, BLU), (100, 338, BLU), (200, 338, BLU)],
 9: [(65, 80, BLU), (150, 80, BLU), (235, 80, BLU), (65, 200, RED), (150, 200, RED), (235, 200, RED), (65, 320, GRN), (150, 320, GRN), (235, 320, GRN)],
}
R = {2: 72, 3: 62, 4: 58, 5: 50, 6: 48, 7: 40, 8: 42, 9: 40}
# 一筒：大きい輪を重ねる
p1 = ''.join(f'<circle cx="150" cy="200" r="{r}" fill="{c}"/>' for r, c in [(120, BLU), (104, '#fff'), (92, RED), (76, '#fff'), (64, GRN), (40, '#fff'), (26, RED)])
p1 += ''.join(f'<circle cx="{150+83*math.cos(a*math.pi/4):.1f}" cy="{200+83*math.sin(a*math.pi/4):.1f}" r="7" fill="#fff"/>' for a in range(8))
save('Pin1', p1)
for n, ps in P.items():
    save(f'Pin{n}', ''.join(pin(x, y, R[n], c) for x, y, c in ps))
save('Pin5-Dora', ''.join(pin(x, y, R[5], RED) for x, y, _ in P[5]))

# 索子：竹の棒（丸い角・節）
def stick(x, y, h, c, w=34, rot=0):
    t = y - h / 2
    return (f'<g transform="rotate({rot} {x} {y})"><rect x="{x-w/2}" y="{t}" width="{w}" height="{h}" rx="{w/2}" fill="{c}"/>'
            f'<rect x="{x-w/2+6}" y="{y-5}" width="{w-12}" height="10" rx="5" fill="#fff" opacity=".7"/>'
            f'<rect x="{x-3}" y="{t+10}" width="6" height="{h/2-22}" rx="3" fill="#fff" opacity=".45"/></g>')
S = {
 2: [(150, 110, GRN), (150, 290, GRN)],
 3: [(150, 110, GRN), (90, 290, GRN), (210, 290, GRN)],
 4: [(95, 110, GRN), (205, 110, GRN), (95, 290, GRN), (205, 290, GRN)],
 5: [(80, 110, GRN), (220, 110, GRN), (150, 200, RED), (80, 290, GRN), (220, 290, GRN)],
 6: [(70, 110, GRN), (150, 110, GRN), (230, 110, GRN), (70, 290, GRN), (150, 290, GRN), (230, 290, GRN)],
 7: [(150, 72, RED), (70, 200, GRN), (150, 200, GRN), (230, 200, GRN), (70, 328, GRN), (150, 328, GRN), (230, 328, GRN)],
 # 八索は実物どおり、上の段が山形（∧∧）、下の段が谷形（∨∨）
 8: [(58, 110, GRN, 16), (112, 110, GRN, -16), (188, 110, GRN, 16), (242, 110, GRN, -16), (58, 290, GRN, -16), (112, 290, GRN, 16), (188, 290, GRN, -16), (242, 290, GRN, 16)],
 9: [(70, 72, GRN), (150, 72, RED), (230, 72, GRN), (70, 200, GRN), (150, 200, RED), (230, 200, GRN), (70, 328, GRN), (150, 328, RED), (230, 328, GRN)],
}
H = {2: 150, 3: 150, 4: 150, 5: 120, 6: 150, 7: 108, 8: 150, 9: 108}
W = {8: 34}
for n, ps in S.items():
    save(f'Sou{n}', ''.join(stick(p[0], p[1], H[n], p[2], W.get(n, 42), *p[3:]) for p in ps))
save('Sou5-Dora', ''.join(stick(x, y, H[5], RED, 42) for x, y, _ in S[5]))
# 一索：鳥（丸い体・尾羽・赤いとさか）。どの牌か一目で分かる大きさ
bird = (f'<path d="M150 330 C 70 330 60 250 95 215 C 70 170 100 120 150 125 C 205 120 230 170 210 215 C 245 250 230 330 150 330 Z" fill="{GRN}"/>'
        f'<path d="M150 330 L 115 380 L 150 360 L 185 380 Z" fill="{GRN}"/>'
        f'<circle cx="150" cy="95" r="45" fill="{GRN}"/><circle cx="135" cy="88" r="9" fill="#fff"/><circle cx="135" cy="88" r="4" fill="{NAVY}"/>'
        f'<path d="M185 95 L 225 105 L 185 112 Z" fill="#e0a020"/><path d="M130 52 Q 150 20 170 52 Z" fill="{RED}"/>'
        f'<path d="M110 250 Q 150 220 190 250 Q 150 290 110 250 Z" fill="#fff" opacity=".55"/>')
save('Sou1', bird)

# 字牌
for n, ch, c in [('Ton', '東', NAVY), ('Nan', '南', NAVY), ('Shaa', '西', NAVY), ('Pei', '北', NAVY), ('Hatsu', '發', GRN), ('Chun', '中', RED)]:
    save(n, txt(ch, 150, 200, 205, c, sw=4))
save('Haku', f'<rect x="58" y="78" width="184" height="244" rx="18" fill="none" stroke="{BLU}" stroke-width="16"/>')
print('ok', len(os.listdir(OUT)))
