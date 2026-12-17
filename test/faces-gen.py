# 相手の顔（トランプの卓の型 hub-tr）：自前の人物の絵 faces/c0〜c5.svg を作る。python test/faces-gen.py
import os
SK=['#f6d2b8','#eec3a2','#f8dcc6','#e8b896','#f4cfb0','#f9e0cc']
HAIR=['#3a2418','#1f1f2a','#6b3a1e','#2a1a12','#8a5a2a','#14141c']
SHIRT=['#ffffff','#f4f0e6','#ffe9f0','#eaf6ee','#efe8ff','#e8f2ff']
# 髪の形：0 短い・1 眼鏡の短い・2 長い・3 ボブ・4 結んだ髪・5 前髪の多い短い
def hair(i,c):
    back={2:f'<path d="M22 50 Q18 88 30 98 L70 98 Q82 88 78 50 Z" fill="{c}"/>',3:f'<path d="M24 46 Q22 74 32 78 L68 78 Q78 74 76 46 Z" fill="{c}"/>',4:f'<circle cx="78" cy="30" r="9" fill="{c}"/>'}.get(i,'')
    top={0:'M28 46 Q28 18 50 17 Q72 18 72 46 Q66 32 50 31 Q36 31 28 46 Z',1:'M28 44 Q30 18 50 18 Q70 18 72 44 Q62 30 44 33 Q34 35 28 44 Z',2:'M27 50 Q26 17 50 16 Q74 17 73 50 Q70 34 58 30 Q46 38 30 40 Z',3:'M26 50 Q26 16 50 16 Q74 16 74 50 Q72 34 50 33 Q30 34 26 50 Z',4:'M28 46 Q28 18 50 17 Q72 18 72 46 Q68 30 50 29 Q34 30 28 46 Z',5:'M28 46 Q28 16 50 16 Q72 16 72 46 L66 36 L60 40 L54 34 L46 40 L40 34 L34 40 Z'}[i]
    return back,f'<path d="{top}" fill="{c}"/>'
for i in range(6):
    b,t=hair(i,HAIR[i]);sk=SK[i]
    eyes='<path d="M36 42q5-3 10 0M54 42q5-3 10 0" fill="none" stroke="'+HAIR[i]+'" stroke-width="2" stroke-linecap="round"/><ellipse cx="42" cy="50" rx="3.2" ry="3.8" fill="#2a1a12"/><ellipse cx="58" cy="50" rx="3.2" ry="3.8" fill="#2a1a12"/><circle cx="43.2" cy="48.6" r="1.1" fill="#fff"/><circle cx="59.2" cy="48.6" r="1.1" fill="#fff"/>'
    if i==1:eyes+='<g fill="none" stroke="#2a1a12" stroke-width="1.8"><circle cx="42" cy="50" r="6"/><circle cx="58" cy="50" r="6"/><path d="M48 50h4"/></g>'
    cheek='<circle cx="37" cy="58" r="3.5" fill="#ff8a8a55"/><circle cx="63" cy="58" r="3.5" fill="#ff8a8a55"/>' if i in (2,3,4) else '<circle cx="37" cy="58" r="3" fill="#ff8a8a33"/><circle cx="63" cy="58" r="3" fill="#ff8a8a33"/>'
    svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{b}
<path d="M14 100 Q16 78 36 74 L64 74 Q84 78 86 100 Z" fill="{SHIRT[i]}"/><path d="M42 74 L50 84 L58 74 Z" fill="#0002"/>
<rect x="43" y="62" width="14" height="14" rx="4" fill="{sk}"/>
<ellipse cx="50" cy="48" rx="21" ry="23" fill="{sk}"/><ellipse cx="29" cy="51" rx="3" ry="5" fill="{sk}"/><ellipse cx="71" cy="51" rx="3" ry="5" fill="{sk}"/><path d="M49 53q1 3 2 0" fill="none" stroke="#c98a70" stroke-width="1.4"/>{t}{eyes}{cheek}
<path d="M44 61 Q50 66 56 61" fill="none" stroke="#a0473a" stroke-width="2" stroke-linecap="round"/></svg>'''
    open(os.path.join(os.path.dirname(__file__),'..','faces',f'c{i}.svg'),'w',encoding='utf-8').write(svg)
