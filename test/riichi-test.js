// 日本麻雀のアガリ判定・役・符・点数を、手で作った例と照合する。 node test/riichi-test.js
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','riichi.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const R=new Function(L+';return{P,kd,cnt34,shanten,waits,score,newGame,cpuStep,resolve,nextKyoku,turnOpts,callOpts,kakan,discard,kita,agari,ryuu,deal}')();
const {P,kd,cnt34,shanten,waits,score}=R;
let ok=0,ng=0;
const eq=(name,got,want)=>{const g=JSON.stringify(got),w=JSON.stringify(want);if(g===w)ok++;else{ng++;console.log('NG',name,'\n  got ',g,'\n  want',w)}};
// 鳴き：'p:666m' ポン、'c:345s' チー、'k:1111z' 明槓、'a:1111z' 暗槓
const M=s=>s.split(' ').filter(Boolean).map(x=>{const[t,v]=x.split(':');return{t:{p:'pon',c:'chi',k:'kan',a:'ankan'}[t],ids:P(v)}});
// 既定：子（自風 南）、場風 東、ドラなし
function sc(hand,win,o={}){
 const ids=P(hand),melds=M(o.m||''),w=ids.find(x=>kd(x)==kd(P(win)[0]));
 const r=score({hand:ids,melds,win:w,tsumo:!!o.tsumo,sw:o.oya?27:28,rw:27,riichi:o.riichi||0,ipp:o.ipp||0,haitei:o.haitei,houtei:o.houtei,rinshan:o.rinshan,chankan:o.chankan,tenhou:o.tenhou,
  dora:o.dora?P(o.dora):[],ura:o.ura?P(o.ura):[],oya:!!o.oya,s3:!!o.s3,kita:o.kita||0});
 if(!r)return null;
 const out={han:r.han,fu:r.fu};
 if(o.tsumo)out.pay=r.pay.oya==r.pay.ko||o.oya?r.pay.oya+' all':r.pay.ko+'/'+r.pay.oya;else out.pay=r.pay.ron;
 if(o.yaku)out.yaku=r.yaku.map(y=>y[0]).sort();
 return out;
}
// 子の平和ツモ 20符2翻 400/700
eq('平和ツモ',sc('123456m789p23455s','4s',{tsumo:1}),{han:2,fu:20,pay:'400/700'});
// 平和ロン 30符1翻 1000
eq('平和ロン',sc('123456m789p23455s','4s'),{han:1,fu:30,pay:1000});
// 親の平和ツモ 20符2翻 700オール
eq('親の平和ツモ',sc('123456m789p23455s','4s',{tsumo:1,oya:1}),{han:2,fu:20,pay:'700 all'});
// 立直七対子ロン 25符3翻 3200
eq('七対子',sc('1122m3344p5566s77z','7z',{riichi:1}),{han:3,fu:25,pay:3200});
// 国士無双 子32000・親48000
eq('国士無双 子',sc('19m19p19s1234567z1m','1m'),{han:13,fu:0,pay:32000});
eq('国士無双 親',sc('19m19p19s1234567z1m','1m',{oya:1}),{han:13,fu:0,pay:48000});
// 喰いタン：ポン666m・チー345s、単騎 30符1翻 1000
eq('喰いタン',sc('234m567p88s','8s',{m:'p:666m c:345s'}),{han:1,fu:30,pay:1000});
// 役なし（123m があるのでタンヤオにならない）
eq('役なし',sc('123m567p88s','8s',{m:'p:666m c:345s'}),null);
// 河底撈魚だけで1翻
eq('河底',sc('123m567p88s','8s',{m:'p:666m c:345s',houtei:1}),{han:1,fu:30,pay:1000});
// 立直一発ツモ平和タンヤオ 5翻 満貫 2000/4000
eq('満貫ツモ',sc('234567m234p67888s','6s',{tsumo:1,riichi:1,ipp:1,yaku:1}),{han:5,fu:20,pay:'2000/4000',yaku:['一発','断幺九','平和','立直','門前清自摸和'].sort()});
// 清一色・一気通貫・平和のロン 9翻 倍満 16000
eq('倍満',sc('123456789p234p99p','9p'),{han:9,fu:30,pay:16000});
// 門前ツモ・混一色・一気通貫・白 7翻 跳満 3000/6000
eq('跳満',sc('123456789m555z11z','9m',{tsumo:1}),{han:7,fu:40,pay:'3000/6000'});
// 立直ツモ平和タンヤオ一盃口清一色 11翻 三倍満 6000/12000
eq('三倍満',sc('22334456677888m','5m',{tsumo:1,riichi:1}),{han:11,fu:20,pay:'6000/12000'});
// 上に ドラ2（表示牌1m → ドラ2m が2枚） 13翻 数え役満 8000/16000
eq('数え役満',sc('22334456677888m','5m',{tsumo:1,riichi:1,dora:'1m'}),{han:13,fu:20,pay:'8000/16000'});
// 大三元 32000
eq('大三元',sc('555666777z123m44p','4p'),{han:13,fu:0,pay:32000});
// 四暗刻ツモ（単騎） 8000/16000
eq('四暗刻',sc('111m333p555s777z22m','2m',{tsumo:1}),{han:13,fu:0,pay:'8000/16000'});
// シャンポンのロンは明刻あつかい → 三暗刻・対々和・中 5翻 満貫 8000
eq('四暗刻くずれ',sc('111m333p555s22m777z','7z',{yaku:1}),{han:5,fu:50,pay:8000,yaku:['三暗刻','対々和','役牌 中'].sort()});
// 立直のみ、幺九の暗刻 40符1翻 1300
eq('40符1翻',sc('111m234p567s789s55p','4p',{riichi:1}),{han:1,fu:40,pay:1300});
// 立直平和タンヤオドラ1 30符4翻 子7700・親11600
eq('30符4翻 子',sc('234567m345p67888s','6s',{riichi:1,dora:'2m'}),{han:4,fu:30,pay:7700});
eq('30符4翻 親',sc('234567m345p67888s','6s',{riichi:1,dora:'2m',oya:1}),{han:4,fu:30,pay:11600});
// 鳴き対々和 中：符 20+2(222m明刻)+4(中明刻)+8(999p暗刻)+4(444s暗刻)+2(単騎)=40 → 40符3翻 5200
eq('対々和',sc('999p444s33s','3s',{m:'p:222m p:777z'}),{han:3,fu:40,pay:5200});
// 混全帯幺九：符 20+10+8(999m)+2(場風の雀頭)+2(辺張)=42→50 50符2翻 3200
eq('チャンタ',sc('123m999m789p789s11z','3m'),{han:2,fu:50,pay:3200});
// 純全帯幺九・三色同順 5翻 満貫 8000
eq('純チャン三色',sc('123m123p123s789p99m','7p'),{han:5,fu:40,pay:8000});
// 小三元（白・發・小三元）4翻50符 → 満貫 8000（切り上げ満貫ではなく 3200×… の上限）
eq('小三元',sc('555z666z77z123m456p','6p',{yaku:1}),{han:4,fu:50,pay:8000,yaku:['小三元','役牌 白','役牌 發'].sort()});
// 暗槓（東）からの嶺上開花：符 20+32+2(ツモ)=54→60 60符3翻 2000/3900
eq('嶺上開花',sc('234m567p678s55s','8s',{tsumo:1,rinshan:1,m:'a:1111z'}),{han:3,fu:60,pay:'2000/3900'});
// 緑一色・九蓮宝燈
eq('緑一色',sc('223344666888s66z','6z'),{han:13,fu:0,pay:32000});
eq('九蓮宝燈',sc('11123455678999m','5m'),{han:13,fu:0,pay:32000});
// 親・連風牌（東場の東家）の雀頭 4符：20+10+4+2(嵌張)=36→40 40符1翻 親2000
eq('連風牌の雀頭',sc('123m234m456p789s11z','3m',{riichi:1,oya:1}),{han:1,fu:40,pay:2000});
// 天和（七対子形） 16000オール
eq('天和',sc('1122m3344p5566s77z','7z',{tsumo:1,oya:1,tenhou:1}),{han:13,fu:0,pay:'16000 all'});
// 赤ドラ（0＝赤5）
eq('赤ドラ',sc('234067m234p67888s','6s',{riichi:1}),{han:4,fu:30,pay:7700});
// アガリでない形
eq('アガリでない',sc('123456m789p23456s','6s'),null);
eq('国士の頭なし',sc('19m19p19s1234567z2m','2m'),null);
// 三麻（ツモ損なし・抜きドラ・1萬の次は9萬）
// 子の30符1翻ツモ：base240 → 親 r100(600)=600、子 r100(360)=400、合計1000＝ロンと同じ
eq('三麻 子ツモ',sc('111m234p567s789s55p','4p',{tsumo:1,s3:1,riichi:1,yaku:1}),{han:2,fu:30,pay:'800/1200',yaku:['立直','門前清自摸和'].sort()});
// 親の平和ツモタンヤオ 20符3翻：base640 → 子が r100(1920)=2000 ずつ（4人打ちなら 1300オール）
eq('三麻 親ツモ',sc('234p567p234s678s88p','8s',{tsumo:1,s3:1,oya:1}),{han:3,fu:20,pay:'2000 all'});
// 抜きドラ2枚（北が2枚出ている）。立直平和ロン＋抜きドラ2＝4翻30符 7700
eq('三麻 抜きドラ',sc('123p456p789s23455s','4s',{riichi:1,s3:1,kita:2}),{han:4,fu:30,pay:7700});
// 表示牌が西なら北がドラ：抜いた北もドラ。表示牌1萬ならドラは9萬
eq('三麻 北がドラ',sc('123p456p789s23455s','4s',{riichi:1,s3:1,kita:1,dora:'3z'}),{han:4,fu:30,pay:7700});
// 表示牌1萬 → ドラ9萬が3枚。立直＋ドラ3＝4翻、符 20+10+8+8+2(単騎)=48→50 → 満貫 8000
eq('三麻 1萬の次は9萬',sc('111m999m456p789p55s','5s',{riichi:1,s3:1,dora:'1m'}),{han:4,fu:50,pay:8000});
// 向聴数と待ち
eq('向聴 国士テンパイ',shanten(cnt34(P('19m19p19s1234567z'))),0);
eq('向聴 七対子1向聴',shanten(cnt34(P('1122m3344p556s7z'))),1);
eq('向聴 一般形',shanten(cnt34(P('123m456p789s1z2z3z4z'))),2);
eq('待ち 九蓮',waits(cnt34(P('1112345678999m')),[]).map(k=>k+1),[1,2,3,4,5,6,7,8,9]);
eq('待ち 4枚使い（純カラはテンパイにしない）',waits(cnt34(P('1111m234p567s789s')),[]),[]);
// 槍槓：奪われた牌は加槓に残らない（ポンに戻る）。局が変わると立直の位置 rAt は戻る
{const S=R.newGame(1,Math.random,4);S.lvs=[1,1,1,1];
 S.melds[0]=[{t:'pon',ids:[40,41,42],from:2}];S.hands[0]=[43,0,4,8,12,16,20,24,28,32,36,44];
 S.hands[1]=P('13p456s789s123m55z');S.turn=0;S.phase='turn';R.kakan(S,0,10);S.ans[1]={t:'ron'};R.resolve(S);
 eq('槍槓のあと加槓はポンに戻る',[S.res.t,S.res.yaku.map(y=>y[0]).filter(y=>!/ドラ/.test(y)),S.melds[0][0].t,S.melds[0][0].ids.length],['agari',['槍槓'],'pon',3]);
 S.rAt=[-1,5,-1,-1];R.nextKyoku(S);eq('局ごとに rAt を戻す',S.rAt,[-1,-1,-1,-1]);}
// ── 天鳳に合わせたルール（資料\日本麻雀.md の R1〜R7） ──
const G=(n=4)=>{const S=R.newGame(1,Math.random,n);S.lvs=Array(n).fill(1);return S};
const tot=S=>S.score.reduce((a,b)=>a+b,0)+S.kyotaku*1000;
const shoot=(S,ids,ans)=>{S.turn=0;S.phase='turn';S.drawn=null;S.hands[0][0]=ids;R.discard(S,0,ids,false);S.ans={};for(const q in S.ask)S.ans[q]=ans[q]||null;R.resolve(S)};
// R1 ダブロン：0 が切った 4m に 1・2 がロン。本場と供託は打った人から近い 1 だけ
{const S=G();S.honba=1;S.kyotaku=1;const t0=tot(S);S.hands[1]=P('23m456p678s234s55p');S.hands[2]=P('56m456p678s234s88p');S.hands[3]=P('1234567z19m19p1s');
 shoot(S,13,{1:{t:'ron'},2:{t:'ron'}});const m=S.res.more||[];
 eq('ダブロン',[S.res.w,m.length&&m[0].w,S.res.honba,S.res.kt,m.length&&m[0].honba,m.length&&m[0].kt,tot(S)==t0],[1,2,1,1,0,0,true]);}
// R1 三家和は途中流局
{const S=G();S.hands[1]=P('23m456p678s234s55p');S.hands[2]=P('56m456p678s234s88p');S.hands[3]=P('44m456p678s234s66p');
 shoot(S,13,{1:{t:'ron'},2:{t:'ron'},3:{t:'ron'}});eq('三家和は途中流局',[S.res.t,S.res.abort,S.res.d.join()],['ryuu','三家和','0,0,0,0']);}
// R2 九種九牌（最初のツモだけ）
{const S=G();S.hands[S.oya]=P('19m19p19s1234z55m6m7z');S.drawn=S.hands[S.oya][13];S.turn=S.oya;S.phase='turn';
 eq('九種九牌を宣言できる',R.turnOpts(S,S.oya).kyuu,true);S.first=S.first.map(()=>0);eq('鳴かれた後は九種九牌なし',R.turnOpts(S,S.oya).kyuu,false);}
// R2 四風連打
{const S=G();for(let i=0;i<4;i++){const q=(S.oya+i)%4;S.turn=q;S.phase='turn';S.drawn=null;S.hands[q][0]=108+i;R.discard(S,q,108+i,false);if(S.phase=='call'){S.ans={};for(const x in S.ask)S.ans[x]=null;R.resolve(S)}}
 eq('四風連打',S.res&&S.res.abort,'四風連打');}
// R3 流し満貫（子 1）：親 4000・子 2000 ずつ、聴牌料なし
{const S=G();S.oya=0;S.river=[[],P('19m19p').map(id=>({id,r:0,n:0})),P('1m2m').map(id=>({id,r:0,n:0})),[]];S.hands=S.hands.map(()=>P('1357m1357p1357s1z'));R.ryuu(S);
 eq('流し満貫',[S.res.ng,S.res.d],[[1],[-4000,8000,-2000,-2000]]);}
// R7 三麻の聴牌料は場に2000
{const S=G(3);S.river=S.river.map(()=>[]);S.hands=[P('123p456p789s1122z'),P('1357p1357s19m135z'),P('1357p1357s19m135z')];R.ryuu(S);eq('三麻の聴牌料',S.res.d,[2000,-1000,-1000]);}
// R5 パオ：大三元を確定させた 2 が、ツモなら全額、0 からのロンなら半分を払う
{const mk=()=>{const S=G();S.oya=3;S.melds[1]=[{t:'pon',ids:P('555z'),from:2},{t:'pon',ids:P('666z'),from:2},{t:'pon',ids:P('777z'),from:2}];S.pao[1]=2;S.hands[1]=P('11m2m2m');S.first=S.first.map(()=>0);S.honba=0;S.kyotaku=0;return S};
 let S=mk();S.hands[1].push(2);R.agari(S,1,-1,2,0);eq('パオはツモの全額',[S.res.d,S.res.pao],[[0,32000,-32000,0],2]);
 S=mk();R.agari(S,1,0,2,0);eq('パオはロンの半分',S.res.d,[-16000,32000,-16000,0]);}
// R6 三麻：抜いた北でロンできる（一発は付く：天鳳は巡消しがロンの打診の後）。槍槓は付かない。通れば一発が消える
{const S=G(3);S.hands[1]=P('11p22p33p44p55p66p4z');S.riichi[1]=1;S.ipp=[1,1,1];
 S.hands[0][0]=121;S.turn=0;S.phase='turn';S.drawn=121;R.kita(S,0);
 eq('抜いた北でロン',[S.phase,JSON.stringify(S.ask&&S.ask[1]),S.ipp.join()],['call','[{"t":"ron"}]','1,1,1']);
 S.ans={1:{t:'ron'}};for(const q in S.ask)if(q!='1')S.ans[q]=null;R.resolve(S);eq('北のロンに一発は付き槍槓は付かない',[S.res.t,S.res.yaku.some(y=>y[0]=='一発'),S.res.yaku.some(y=>y[0]=='槍槓')],['agari',true,false]);}
{const S=G(3);S.hands[1]=P('11p22p33p44p55p67p4z');S.riichi[1]=1;S.ipp=[1,1,1];
 S.hands[0][0]=121;S.turn=0;S.phase='turn';S.drawn=121;R.kita(S,0);S.ans={};for(const q in S.ask)S.ans[q]=null;R.resolve(S);eq('北が通ったら一発が消える',S.ipp.join(),'0,0,0');}
// 三麻：リーチ中は引いた北だけ抜ける（手の中の北を抜くと待ちが変わる）
{const S=G(3);S.hands[0]=P('11p22p33p44p55p66p4z');S.riichi[0]=1;S.turn=0;S.phase='turn';S.hands[0].push(P('9s')[0]);S.drawn=S.hands[0][13];
 const a=R.turnOpts(S,0).kita;S.hands[0][13]=122;S.drawn=122;eq('リーチ中の北抜き',[a,R.turnOpts(S,0).kita],[false,true]);}
// R4 延長：東4局でトップが30000未満なら南入、延長中に30000に届いたら終わる。東風は南4まで
{const S=G();S.kyoku=3;S.score=[28000,26000,24000,22000];S.after={ren:0,draw:0};R.nextKyoku(S);eq('南入',[S.phase,S.kyoku],['turn',4]);
 S.score=[31000,25000,22000,22000];S.after={ren:0,draw:0};R.nextKyoku(S);eq('延長はトップが30000で終わる',S.phase,'end');}
{const S=G();S.kyoku=4;S.oya=0;S.score=[25000,31000,22000,22000];S.after={ren:1,draw:0};R.nextKyoku(S);eq('延長でも親の連荘が先',[S.phase,S.kyoku],['turn',4]);
 S.score=[22000,22000,25000,22000];S.score[S.oya]=31000;S.after={ren:1,draw:0};R.nextKyoku(S);eq('延長で親がトップで届けば和了やめ',S.phase,'end');}
{const S=G();S.kyoku=7;S.score=[28000,26000,24000,22000];S.after={ren:0,draw:0};R.nextKyoku(S);eq('東風の延長は南4まで',S.phase,'end');}
console.log(`照合 ${ok}件 一致、${ng}件 不一致`);

// ── 進行の検査：CPU 4人で何局も回して、点と牌の数が合うか ──
let games=0,hands=0,agari=0,ryuu=0;
for(let g=0;g<40;g++){
 const n=g%4==3?3:4,S=R.newGame(g%2?2:1,Math.random,n);S.lvs=[0,1,2,2];
 let st=0;
 while(S.phase!='end'&&st++<5000){
  if(S.phase=='turn')R.cpuStep(S);
  else if(S.phase=='call')R.resolve(S);
  else if(S.phase=='over'){hands++;S.res.t=='agari'?agari++:ryuu++;R.nextKyoku(S)}
  const tot=S.score.reduce((a,b)=>a+b,0)+S.kyotaku*1000;
  if(tot!==(n==3?105000:100000)){console.log('点が合わない',tot,S.score,S.kyotaku);process.exit(1)}
  if(S.phase=='turn'||S.phase=='call'){
   const t=S.live.length+S.dead.length+S.hands.flat().length+S.melds.flat().reduce((a,m)=>a+m.ids.length,0)+S.river.flat().filter(e=>!e.c).length+S.kita.flat().length;
   if(t!==(n==3?108:136)){console.log('牌の数が合わない',t);process.exit(1)}
   S.hands.forEach((h,p)=>{const need=13-3*S.melds[p].length+(S.phase=='turn'&&S.turn==p?1:0);if(h.length!=need){console.log('手牌の数',p,h.length,need,S.phase);process.exit(1)}});
  }
 }
 if(S.phase!='end'){console.log('終わらない');process.exit(1)}
 games++;
}
console.log(`進行 ${games}半荘/東風 ${hands}局（アガリ${agari}・流局${ryuu}）点と牌の数はずっと一致`);
if(ng)process.exit(1);
