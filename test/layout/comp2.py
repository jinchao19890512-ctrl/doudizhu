import json,sys
from PIL import Image,ImageDraw,ImageFont
src,out=sys.argv[1],sys.argv[2]
ref=Image.open(r'C:/Users/kim10/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_7fff644c-c919-4ce5-9558-910e476010bf/layout/trump-手本.jpg').convert('RGB')
R={'番':((36,706),'L_番'),'出した直後':((747,1417),'L_出した直後'),'結果1段目':((1456,2129),'L_帯'),'結果2段目':((2167,2840),'L_板')}
f=ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc',20);fs=ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc',15)
H=390;rows=[('場面','部品','手本の箱 x左-右 y上-下','実測の箱','最大のずれ','')]
for i,(k,((a,b),fn)) in enumerate(R.items()):
    J=json.load(open(f'{src}/{fn}.json',encoding='utf-8'))
    r=ref.crop((0,a,1200,b));r=r.resize((int(r.width*H/r.height),H))
    m=Image.open(f'{src}/{fn}.png').convert('RGB');m=m.resize((int(m.width*H/m.height),H));d=ImageDraw.Draw(m);W=m.width
    for n,rb,mb in J['parts']:
        if n=='手札' and mb: mb=[mb[0],mb[1],mb[2],min(mb[3],93)]
        if rb:d.rectangle((rb[0]*W/100,rb[2]*H/100,rb[1]*W/100,rb[3]*H/100),outline=(255,220,0),width=2)
        if mb:d.rectangle((mb[0]*W/100,mb[2]*H/100,mb[1]*W/100,mb[3]*H/100),outline=(0,230,255),width=2);d.text((mb[0]*W/100+2,mb[2]*H/100+1),n,fill=(0,230,255),font=fs,stroke_width=2,stroke_fill='black')
        dev=max(abs(x-y) for x,y in zip(rb,mb)) if rb and mb else None
        rows.append((k,n,'%d-%d %d-%d'%tuple(rb) if rb else '-','%d-%d %d-%d'%tuple(mb) if mb else 'この時は出ていない',str(dev) if dev is not None else '-','OK' if dev is not None and dev<=2 else ('枚数による' if n=='自分の出した札' or n=='右の出した札' else ('要確認' if dev else ''))))
    rows.append((k,'重なり（ボタン・帯・字×札）','0件','%d件'%len(J['ov']),'',''))
    c=Image.new('RGB',(r.width+m.width+20,H+34),'white');dd=ImageDraw.Draw(c)
    dd.text((6,4),'手本：'+k,fill='black',font=f);dd.text((r.width+26,4),'闘地主 844×390（黄＝手本の箱・水色＝実測）：'+k,fill='black',font=f)
    c.paste(r,(0,34));c.paste(m,(r.width+20,34));c.save(f'{out}/重ね_{i+1}_{k}.png')
cw=[110,220,190,190,90,110];t=Image.new('RGB',(sum(cw)+20,30*len(rows)+20),'white');d=ImageDraw.Draw(t)
for j,row in enumerate(rows):
    x=10
    for w,v in zip(cw,row):d.text((x,10+30*j),v,fill=('black' if j else (0,0,160)) if v not in('要確認',) else (200,0,0),font=fs);x+=w
    d.line((10,38+30*j,sum(cw)+10,38+30*j),fill=(220,220,220))
t.save(f'{out}/表_手本の箱と実測_844.png');print(len(rows))
