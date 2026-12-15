# 札の絵を作る：左上に大きな数字とマーク、右下に大きなマーク（スマホ向けの重ねて読める型）
# J/Q/K・ジョーカーの人物は Kennard の SVG（CC0、cards-kennard/）から上半身だけ切り出して使う
# 使い方: python test/mkcards.py   （doudizhu フォルダで）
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
            f'<defs>{defs}</defs><rect x="1.5" y="1.5" width="237" height="333" rx="16" fill="#fff" stroke="#9aa3ad" stroke-width="3"/>')
def defs_of(name):
    t = (src / f'{name}.svg').read_text(encoding='utf-8')
    return re.search(r'<defs>(.*?)</defs>', t, re.S).group(1)
n = 0
for r in '23456789TJQKA':
    for s in 'SHCD':
        col = RED if s in 'HD' else BLK
        lab = RK.get(r, r)
        fit = ' textLength="58" lengthAdjust="spacingAndGlyphs"' if lab == '10' else ''
        body = f'<text x="35" y="70" font-size="70" {FONT} fill="{col}" text-anchor="middle"{fit}>{lab}</text>' + suit(s, 13, 82, 44, col)
        defs = ''
        if r in 'JQK':
            defs = defs_of(r + s)
            sym = f'{s}{r}'  # Kennard の上半身の部品は id が「マーク＋数字＋番号」（例 HK1）
            ids = sorted(set(re.findall(rf'id="({s}{r}\d)"', defs)))
            # 上半身（部品の上半分）を右下の枠に、顔が入るよう中央を切り出す
            art = ''.join(f'<use xlink:href="#{i}" width="1300" height="2000"/>' for i in ids)
            body += (f'<svg x="66" y="92" width="164" height="234" viewBox="283 0 734 1046" preserveAspectRatio="xMidYMin slice">{art}</svg>'
                     f'<rect x="66" y="92" width="164" height="234" rx="6" fill="none" stroke="{col}" stroke-width="3"/>')
        else:
            body += suit(s, 112, 196, 116, col)
        f = r + s
        (out / f'{f}.svg').write_text(head(defs) + body + '</svg>', encoding='utf-8'); n += 1
for f, col in (('1J', RED), ('2J', BLK)):  # 1J＝大（色付き）、2J＝小（黒）
    defs = defs_of(f)
    ids = sorted(set(re.findall(r'id="(J\d\d)"', defs)))
    art = ''.join(f'<use xlink:href="#{i}" width="1300" height="2000"/>' for i in ids)
    letters = ''.join(f'<text x="30" y="{48+i*40}" font-size="40" {FONT} fill="{col}" text-anchor="middle">{c}</text>' for i, c in enumerate('JOKER'))
    body = letters + f'<svg x="58" y="60" width="176" height="268" viewBox="0 0 1300 2000" preserveAspectRatio="xMidYMid meet">{art}</svg>'
    (out / f'{f}.svg').write_text(head(defs) + body + '</svg>', encoding='utf-8'); n += 1
assert n == 54, n
print('作った札', n)
