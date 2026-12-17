import sys
from PIL import Image,ImageDraw,ImageFont
src,out=sys.argv[1],sys.argv[2]
ref=Image.open(r'C:/Users/kim10/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_7fff644c-c919-4ce5-9558-910e476010bf/layout/trump-手本.jpg').convert('RGB')
R={'番':(36,706),'出した直後':(747,1417),'結果1段目':(1456,2129),'結果2段目':(2167,2840)}
M={'番':'L_番','出した直後':'L_出した直後','結果1段目':'L_帯','結果2段目':'L_板'}
f=ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc',22)
H=390;rows=[]
for k,(a,b) in R.items():
    r=ref.crop((0,a,1200,b));r=r.resize((int(r.width*H/r.height),H))
    m=Image.open(f'{src}/{M[k]}.png').convert('RGB');m=m.resize((int(m.width*H/m.height),H))
    row=Image.new('RGB',(r.width+m.width+20,H+34),'white');d=ImageDraw.Draw(row)
    d.text((6,4),'手本：'+k,fill='black',font=f);d.text((r.width+26,4),'闘地主（844×390）：'+k,fill='black',font=f)
    row.paste(r,(0,34));row.paste(m,(r.width+20,34));rows.append(row)
W=max(x.width for x in rows);c=Image.new('RGB',(W,sum(x.height for x in rows)),'white');y=0
for x in rows:c.paste(x,(0,y));y+=x.height
c.save(out+'/横844_手本と4場面.png')
ps=['P_番','P_出した直後','P_帯','P_板'];ims=[Image.open(f'{src}/{p}.png').convert('RGB') for p in ps]
w,h=ims[0].size;c=Image.new('RGB',(w*4+30,h+60),'white');d=ImageDraw.Draw(c);f2=ImageFont.truetype('C:/Windows/Fonts/meiryob.ttc',40)
for i,(im,t) in enumerate(zip(ims,['自分の番','出した直後','結果1段目','結果2段目'])):c.paste(im,(i*(w+10),60));d.text((i*(w+10)+10,8),t,fill='black',font=f2)
c.resize((c.width//2,c.height//2)).save(out+'/縦375_4場面.png')
im=Image.open(f'{src}/N_番.png').convert('RGB');W,H=im.size;d=ImageDraw.Draw(im);n=47*2
d.rounded_rectangle((-60,int(H*.3),n,int(H*.7)),radius=50,fill=(0,0,0));d.rounded_rectangle((W-n,int(H*.3),W+60,int(H*.7)),radius=50,fill=(0,0,0))
d.rectangle((0,0,n,H),outline=(255,60,60),width=3);d.rectangle((W-n,0,W,H),outline=(255,60,60),width=3)
im.save(out+'/切り欠き47px_844.png');print('ok')
