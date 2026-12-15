# 札の絵を作る：左上に大きな数字とマーク、右下に大きなマーク（スマホ向けの重ねて読める型）
# J/Q/K は王冠・ティアラ・盾、ジョーカーは道化帽の図案（すべてこのスクリプトで描く）
# 使い方: python test/mkcards.py   （doudizhu フォルダで）。cards/＝いつもの、cards-cute/＝かわいい、cards-cool/＝かっこいい
import re, pathlib
src, out = pathlib.Path('cards-kennard'), pathlib.Path('cards')
RED, BLK = '#d4161c', '#1b1b1f'
SUIT = {  # 100×100 の箱
 'H': 'M50 92C22 68 2 48 2 27C2 11 14 2 27 2C38 2 46 9 50 19C54 9 62 2 73 2C86 2 98 11 98 27C98 48 78 68 50 92Z',
 'D': 'M50 2L88 50L50 98L12 50Z',
 'S': 'M50 2C78 26 98 44 98 62C98 77 87 86 74 86C64 86 56 80 52 72C53 84 57 92 67 98L33 98C43 92 47 84 48 72C44 80 36 86 26 86C13 86 2 77 2 62C2 44 22 26 50 2Z',
 'C': 'M50 4A22 22 0 1 1 50 48A22 22 0 1 1 50 4ZM25 36A22 22 0 1 1 25 80A22 22 0 1 1 25 36ZM75 36A22 22 0 1 1 75 80A22 22 0 1 1 75 36ZM40 44L60 44L60 58L40 58ZM46 60C46 80 41 91 32 98L68 98C59 91 54 80 54 60Z'}
RK = {'T': '10'}
FONT = "font-family=\"'Arial Black','Helvetica Neue',Arial,sans-serif\" font-weight=\"900\""
def suit(s, x, y, w, col):
    return f'<path transform="translate({x} {y}) scale({w/100})" d="{SUIT[s]}" fill="{col}"/>'
def head(defs=''):
    return ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 240 336" width="240" height="336">'
            f'<defs>{defs}</defs><rect x="1.5" y="1.5" width="237" height="333" rx="{RX}" fill="{BG}" stroke="{EDGE}" stroke-width="{EW}"/>' + DECO)
def defs_of(name):
    t = (src / f'{name}.svg').read_text(encoding='utf-8')
    return re.search(r'<defs>(.*?)</defs>', t, re.S).group(1)
GOLD, GOLD2, INK = '#f2b705', '#c98f00', '#3a2a00'
def frame(col):
    tint = TINT[col == RED]
    return (f'<rect x="66" y="92" width="164" height="234" rx="10" fill="{tint}" stroke="{col}" stroke-width="3"/>'
            f'<rect x="73" y="99" width="150" height="220" rx="6" fill="none" stroke="{GOLD}" stroke-width="2"/>')
def face(r, s, col):
    g = frame(col)
    if r == 'K':  # 王冠
        g += (f'<path d="M100 196L90 128L122 160L148 112L174 160L206 128L196 196Z" fill="{GOLD}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
              f'<rect x="98" y="190" width="100" height="20" rx="4" fill="{GOLD2}" stroke="{INK}" stroke-width="3"/>'
              + ''.join(f'<circle cx="{x}" cy="{y}" r="7" fill="{col}" stroke="{INK}" stroke-width="2"/>' for x, y in ((90, 128), (148, 112), (206, 128)))
              + f'<circle cx="148" cy="200" r="5" fill="{col}"/><circle cx="122" cy="200" r="4" fill="#fff"/><circle cx="174" cy="200" r="4" fill="#fff"/>')
    elif r == 'Q':  # ティアラ
        g += (f'<path d="M98 200Q148 176 198 200L192 182Q178 166 168 176Q160 138 148 128Q136 138 128 176Q118 166 104 182Z" fill="{GOLD}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>'
              f'<path d="M98 200Q148 176 198 200" fill="none" stroke="{GOLD2}" stroke-width="8" stroke-linecap="round"/>'
              f'<circle cx="148" cy="122" r="8" fill="#fff" stroke="{INK}" stroke-width="2"/>'
              f'<path d="M148 150L156 162L148 174L140 162Z" fill="{col}" stroke="{INK}" stroke-width="2"/>'
              + ''.join(f'<circle cx="{x}" cy="{y}" r="4" fill="#fff" stroke="{INK}" stroke-width="1.5"/>' for x, y in ((112, 180), (184, 180), (128, 188), (168, 188))))
    else:  # 盾
        g += (f'<path d="M114 118L182 118L182 160Q182 196 148 214Q114 196 114 160Z" fill="{col}" stroke="{GOLD}" stroke-width="6" stroke-linejoin="round"/>'
              f'<path d="M114 118L182 118L182 160Q182 196 148 214Q114 196 114 160Z" fill="none" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>'
              + suit(s, 131, 140, 34, '#fff'))
    return g + suit(s, 113, 226, 70, col) + f'<text x="148" y="316" font-size="18" {FONT} fill="{GOLD2}" text-anchor="middle" letter-spacing="6">{ {"K":"KING","Q":"QUEEN","J":"JACK"}[r]}</text>'
def joker(pal):
    a, b, c = pal
    tint = JTINT[a == RED]
    pts = ((70, 136, a), (148, 100, c), (226, 136, b))
    hat = (f'<path d="M98 244Q82 192 70 136Q114 166 130 238Z" fill="{a}"/>'
           f'<path d="M120 240Q130 168 148 100Q166 168 176 240Z" fill="{c}"/>'
           f'<path d="M166 238Q182 166 226 136Q214 192 198 244Z" fill="{b}"/>')
    hat = hat.replace('Z"', f'Z" stroke="{OUT}" stroke-width="3" stroke-linejoin="round"')
    bells = ''.join(f'<circle cx="{x}" cy="{y}" r="11" fill="{GOLD}" stroke="{OUT}" stroke-width="3"/>' for x, y, _ in pts)
    band = (f'<rect x="86" y="236" width="124" height="28" rx="8" fill="{GOLD}" stroke="{OUT}" stroke-width="3"/>'
            + ''.join(f'<path d="M{x} 242L{x+7} 250L{x} 258L{x-7} 250Z" fill="{a if i % 2 else c}"/>' for i, x in enumerate(range(104, 200, 23))))
    star = f'<path d="M148 278L154 292L169 292L157 301L161 315L148 307L135 315L139 301L127 292L142 292Z" fill="{a}" stroke="{OUT}" stroke-width="2" stroke-linejoin="round"/>'
    return f'<rect x="58" y="70" width="174" height="256" rx="12" fill="{tint}"/>' + hat + bells + band + star
# スキンごとの色・形（いつもの＝元の値のまま）
SKINS = {
 'cards': dict(BG='#fff', EDGE='#9aa3ad', EW=3, RX=16, RED=RED, BLK=BLK, GOLD=GOLD, GOLD2=GOLD2, INK=INK, OUT='#1b1b1f', DECO='',
               TINT=('#eef1f6', '#fdeeee'), JTINT=('#f1f2f4', '#fff6e0'), FONT=FONT,
               JPAL=(('#d4161c', '#f2b705', '#2d5bd7'), ('#1b1b1f', '#8a929c', '#4a4f57'))),
 # かわいい：桜色の縁・丸い角・丸い字、赤は桃色、黒はすみれ色。右下に小さな星
 'cards-cute': dict(BG='#fffafc', EDGE='#f4a3c3', EW=5, RX=30, RED='#ec4f86', BLK='#6a4ab0', GOLD='#ffc94d', GOLD2='#e8a21c', INK='#6b3a52', OUT='#6b3a52',
               DECO='<rect x="9" y="9" width="222" height="318" rx="24" fill="none" stroke="#ffd9e8" stroke-width="3" stroke-dasharray="2 7" stroke-linecap="round"/>'
                    '<path d="M28 290L32 300L43 300L34 306L38 317L28 310L18 317L22 306L13 300L24 300Z" fill="#ffd3e4"/><circle cx="52" cy="312" r="5" fill="#d9ccff"/>',
               TINT=('#f1ecff', '#ffeef5'), JTINT=('#f3eeff', '#fff0f6'),
               FONT="font-family=\"'Arial Rounded MT Bold','Hiragino Maru Gothic ProN','Varela Round',Arial,sans-serif\" font-weight=\"900\"",
               JPAL=(('#ec4f86', '#ffc94d', '#7fc8ff'), ('#6a4ab0', '#b9a6ee', '#8f7bd0'))),
 # かっこいい：白銀の札に金の縁・角は鋭く、赤は深紅、黒は濃紺。縦長の細い字（黒地に赤は見づらいと言われたので明るい地）
 'cards-cool': dict(BG='#f4f6f9', EDGE='#c9a14a', EW=4, RX=7, RED='#c8102e', BLK='#1c2333', GOLD='#d9ad4f', GOLD2='#a67c22', INK='#1c2333', OUT='#1c2333',
               DECO='<rect x="9" y="9" width="222" height="318" rx="3" fill="none" stroke="#1c233333" stroke-width="2"/>'
                    '<path d="M231 270L231 327L174 327Z" fill="#c9a14a40"/>',
               TINT=('#e4e8ef', '#f6e4e7'), JTINT=('#e4e8ef', '#f6e4e7'),
               FONT="font-family=\"'Avenir Next Condensed','DIN Condensed','Arial Narrow','Arial Black',Arial,sans-serif\" font-weight=\"800\"",
               JPAL=(('#c8102e', '#d9ad4f', '#2b5fa8'), ('#1c2333', '#7d8a99', '#4a5566'))),
}
def build():
    out.mkdir(exist_ok=True)
    n = 0
    for r in '23456789TJQKA':
        for s in 'SHCD':
            col = RED if s in 'HD' else BLK
            lab = RK.get(r, r)
            fit = ' textLength="58" lengthAdjust="spacingAndGlyphs"' if lab == '10' else ''
            body = f'<text x="35" y="70" font-size="70" {FONT} fill="{col}" text-anchor="middle"{fit}>{lab}</text>' + suit(s, 13, 82, 44, col)
            defs = ''
            if r in 'JQK':
                body += face(r, s, col)
            else:
                body += suit(s, 112, 196, 116, col)
            f = r + s
            (out / f'{f}.svg').write_text(head(defs) + body + '</svg>', encoding='utf-8'); n += 1
    for f, col, pal in (('1J', RED, JPAL[0]), ('2J', BLK, JPAL[1])):  # 1J＝大（色付き）、2J＝小（黒）
        letters = ''.join(f'<text x="30" y="{48+i*40}" font-size="40" {FONT} fill="{col}" text-anchor="middle">{c}</text>' for i, c in enumerate('JOKER'))
        (out / f'{f}.svg').write_text(head() + letters + joker(pal) + '</svg>', encoding='utf-8'); n += 1
    assert n == 54, n

for name, P in SKINS.items():
    globals().update(P); out = pathlib.Path(name); build()
    print('作った札', name, 54)
