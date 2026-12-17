// マッコ（matgo.html）の取り方と点の計算を、手で作った例と照合する。使い方：node test/matgo.js [段の強さの対局数]
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','matgo.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const E=new Function(L+';return{chong,pts,best,step,pick2,goStop,gkPick,aiGk,GUK,settle,deal,acts,aiAct,aiGo,aiPick,left,cntM,HP3,world}')();
if(process.env.HP3)Object.assign(E.HP3,JSON.parse(process.env.HP3)); // 達人の設定を試すとき
const {pts,best,step,pick2,goStop,settle,deal,acts,aiAct,aiGo,aiPick,cntM}=E,mo=c=>c>>2;
let n=0;
const eq=(name,got,want)=>{const g=JSON.stringify(got),w=JSON.stringify(want);if(g!==w)throw new Error(`${name}\n  得た値 ${g}\n  正しい値 ${w}`);n++;console.log('OK',name)};
const so=a=>a.slice().sort((x,y)=>x-y);
// 局面を手で作る（山は最後がめくられる札）
const mk=o=>({hands:[o.h0||[],o.h1||[]],floor:o.fl||[],deck:o.dk||[],caps:[o.c0||[],o.c1||[]],go:o.go||[0,0],gs:o.gs||[6,6],shake:o.sh||[0,0],bomb:[0,0],dummy:[0,0],rev:[[],[]],
 ppk:o.ppk||{},pb:o.pb||{},pk:o.pk||[0,0],tn:o.tn||[0,0],turn:o.t||0,first:0,phase:'play',nag:o.nag||1,ev:[],pend:null,flip:null,played:null,took:[],res:null,score:[0,0]});
// 札番号：月(0〜11)×4＋並び。1月:0光 1短冊 2,3かす／2月:4たね 5短冊／3月:8光 9短冊／4月:12たね 13短冊／5月:16たね 17短冊／6月:20たね 21短冊
// 7月:24たね 25短冊／8月:28光 29たね／9月:32たね 33短冊／10月:36たね 37短冊／11月:40光 41たね 42短冊 43雷(쌍피)／12月:44光 45,46かす 47かす(쌍피)

// ── 点の計算 ──
eq('1 3光（柳なし）=3点',pts([0,8,28]).sum,3);
eq('2 3光（柳の光入り）=2点',pts([0,8,40]).sum,2);
eq('3 5光=15点、4光（柳入り）=4点',[pts([0,8,28,40,44]).sum,pts([0,8,28,40]).sum],[15,4]);
eq('4 고도리＋たね5枚=5+1点',pts([4,12,29,16,20]).sum,6);
eq('5 홍단＋短冊5枚=3+1点',pts([1,5,9,13,42]).sum,4);
eq('6 かす10枚分（쌍피2枚入り）=1点',pts([2,3,6,7,10,11,43,46]).sum,1);
eq('7 菊のさかずきは得な方：かす9枚分＋국진→쌍피で11枚分=2点',best([2,3,6,7,10,11,14,15,18,32]).sum,2);
eq('8 청단・초단 各3点',[pts([21,33,37]).sum,pts([13,17,25]).sum],[3,3]);

// ── 取り方 ──
{const S=mk({h0:[8,50].filter(x=>x<48),fl:[0],dk:[46,10],c1:[2,3]});step(S,{c:8});
 eq('9 쪽：置いた札をめくって取り、かすを1枚もらう',[so(S.caps[0]),S.ev,S.floor,S.caps[1]],[[2,8,10],['쪽'],[0],[3]]);}
{const S=mk({h0:[17],fl:[16],dk:[18],tn:[3,3]});step(S,{c:17});
 eq('10b 最後の番はポクにならず3枚とも取る',[so(S.caps[0]),S.floor,S.ev],[[16,17,18],[],[]]);}
{const S=mk({h0:[17],fl:[16],dk:[46,18],tn:[3,3]});step(S,{c:17});
 eq('10 뻑：出して取った月をめくると3枚とも場に残る',[so(S.floor),S.caps[0],S.ppk,S.ev],[[16,17,18],[],{4:0},['뻑']]);
 S.turn=1;S.hands[1]=[19];S.deck=[46,44];S.caps[0]=[2,3];step(S,{c:19});
 eq('11 뻑먹기：相手のポクを取ると4枚とかす1枚',[so(S.caps[1]),S.caps[0],S.ppk],[[2,16,17,18,19],[3],{}]);}
{const S=mk({h0:[17,1],fl:[16],dk:[46,18]});S.bon=[0,0];step(S,{c:17});
 eq('12b 첫뻑：最初の番のポクで相手から7点（結果の表に出すため bon にも残す）',[S.ev,S.score,S.bon],[['뻑','첫뻑'],[7,-7],[7,0]]);}
{const S=mk({h0:[17,1],fl:[16],dk:[46,18],pk:[2,0],tn:[5,5]});step(S,{c:17});
 eq('12c 쓰리뻑：ポク3回でその場で7点の上がり',[S.phase,S.res.w,S.res.pay,S.score],['over',0,7,[7,-7]]);}
{const S=mk({h0:[17,1],fl:[16],dk:[46,18],pk:[2,0],tn:[2,2]});step(S,{c:17});
 eq('12d 3연뻑：最初の3番続けてポクなら7＋21点',[S.phase,S.res.pay,S.score],['over',28,[28,-28]]);}
{const S=mk({h0:[19],fl:[16,17,18,0],dk:[46,44],ppk:{4:0},c1:[2,3,6]});step(S,{c:19});
 eq('12 자뻑：自分のポクを取るとかす2枚',[so(S.caps[0]),S.caps[1],S.ev],[[2,3,16,17,18,19],[6],['자뻑']]);}
{const S=mk({h0:[21],fl:[20,22,0],dk:[46,23],c1:[2],tn:[1,1]});step(S,{c:21,pick:20});
 eq('13 따닥：場の2枚と出した札・めくった札の4枚とかす1枚',[so(S.caps[0]),S.floor,S.ev],[[2,20,21,22,23],[0],['따닥']]);}
{const S=mk({h0:[10],fl:[8,0],dk:[44,1],c1:[6]});step(S,{c:10});
 eq('14 쓸：番の終わりに場が空でかす1枚',[so(S.caps[0]),S.floor,S.ev],[[0,1,6,8,10],[],['쓸']]);}
{const S=mk({h0:[19,4],fl:[16,17,18,0],dk:[45,44],c1:[2,3]});step(S,{c:19});
 eq('14b 配った時点で場にあった同じ月3枚を4枚目で取ると、かすを1枚もらう（자연뻑）',[so(S.caps[0]),S.caps[1],S.ev],[[2,16,17,18,19],[3],['뻑먹기']]);}
{const S=mk({h0:[21],fl:[20,22,0],dk:[23],c1:[2]});step(S,{c:21,pick:20});
 eq('14d 最後の番の따닥ではかすをもらえない',[so(S.caps[0]),S.caps[1]],[[20,21,22,23],[2]]);}
{const S=mk({h0:[10],fl:[8,0],dk:[1],c1:[6]});step(S,{c:10});
 eq('14c 最後の番で場が空になっても一掃は付かない',[so(S.caps[0]),S.floor,S.ev],[[0,1,8,10],[],[]]);}
{const S=mk({h0:[24,25,26,4],fl:[27,0],dk:[44],c1:[2]});
 eq('15 폭탄ができる手がある',acts(S).some(a=>a.bomb&&a.c==24),true);
 step(S,{c:24,bomb:1});
 eq('16 폭탄：3枚出して4枚取り、かす1枚、×2の印とめくるだけ2回',[so(S.caps[0]),S.bomb[0],S.dummy[0],S.hands[0]],[[2,24,25,26,27],1,2,[4]]);
 eq('17 爆弾のあとは「めくるだけ」が選べる',acts(S).some(a=>a.flip),true);}
{const S=mk({h0:[3],fl:[1,2],dk:[44]});step(S,{c:3,pick:1});
 eq('18 場に同じ月が2枚：選んだ方を取る',[so(S.caps[0]),S.floor.includes(2)],[[1,3],true]);}
{const S=mk({h0:[44],fl:[4,6],dk:[5]});step(S,{c:44});
 eq('19 めくった札で2枚から選ぶときは止まる',[S.phase,so(S.pend.g)],['pick2',[4,6]]);
 pick2(S,4);eq('20 選んだたねを取る',[so(S.caps[0]),S.floor],[[4,5],[6,44]]);}
{const S=mk({h0:[36,37],fl:[],dk:[]});
 eq('21 흔들기：同じ月3枚・場に無しなら3枚どれでも振れる',acts({...S,hands:[[36,37,38],[]]}).filter(a=>a.shake).length,3);}

// ── 上がりの点 ──
{const S=mk({c0:[2,3,6,7,10,11,14,15,18,19,0,8,28],c1:[22,23]}); // かす10枚=1点＋3光=3点
 const R=settle(S,0);eq('22 피박と광박：(1+3)×2×2=16',R.pay,16);}
{const S=mk({c0:[2,3,6,7,10,11,14,15,18,19,0,8,28],c1:[]});eq('22b 相手のかすが0枚なら피박は付かない：(1+3)×2=8',settle(S,0).pay,8);}
{const S=mk({c0:[2,3,6,7,10,11,14,15,18,19],c1:[22,23,26,27,30,31,34]});eq('22c 相手のかす7枚分は피박：1×2=2',settle(S,0).pay,2);}
{const S=mk({c0:[0,8,28,4],c1:[2,3,6,7,10,11,14,40],go:[3,0]}); // 3光=3、ゴー3回
 eq('23 ゴー3回：(3+3)×2=12',settle(S,0).pay,12);}
{const S=mk({c0:[0,8,28],c1:[40,2,3,6,7,10,11],go:[0,1]});
 eq('24 고박：相手がゴーしていたら×2（3×2=6）',settle(S,0).pay,6);}
{const S=mk({c0:[0,8,28],c1:[40,2,3,6,7,10,11],sh:[0,1]});
 eq('25 흔들기は相手がしても×2（3×2=6）',settle(S,0).pay,6);}
{const S=mk({c0:[4,12,16,20,24,36,41],c1:[0,2,3,6,7,10,11]}); // たね7枚=3点、멍박
 eq('26 멍박：たね7枚で×2（3×2=6）',settle(S,0).pay,6);}
{const S=mk({c0:[0,8,28],c1:[40,2,3,6,7,10,11],nag:2});
 eq('27 나가리の持ち越しで×2',settle(S,0).pay,6);}

// ── ゴーとストップ・流れ ──
{const S=mk({h0:[30,45,38],h1:[46],fl:[31,44],dk:[39,34,35],c0:[0,8,4,12,16,20,24,13,17],c1:[2]}); // 2光+たね5=1点+초단に1枚足りない
 step(S,{c:30});eq('28 7点に届かなければそのまま相手の番',[S.phase,S.turn],['play',1]);
 S.turn=0;S.caps[0].push(25);step(S,{c:45});
 eq('29 7点以上になるとゴーかストップを選ぶ',[S.phase,best(S.caps[0]).sum],['go',7]);
 goStop(S,true);eq('30 ゴー：回数と、その時の点を覚えて相手の番',[S.go[0],S.gs[0],S.turn],[1,7,1]);}
{const S=mk({h0:[30],h1:[],fl:[0],dk:[41]});step(S,{c:30});
 eq('31 だれも上がらず札がなくなると流れ（나가리）',[S.phase,S.res.w],['over',-1]);}

// ── 達人の読み：相手が場で取らなかった月の札は、配り直しで相手の手に来にくい ──
{const S=deal(0,1,()=>.5),U=[...S.hands[1],...S.deck],M=[...Array(12).keys()].sort((x,y)=>U.filter(c=>mo(c)==y).length-U.filter(c=>mo(c)==x).length)[0];S.nc=[0,1<<M];let a=0,b=0;
 for(let i=0;i<2000;i++){a+=E.world(S,0,Math.random).hands[1].filter(c=>mo(c)==M).length;b+=E.world(S,0,Math.random,.4).hands[1].filter(c=>mo(c)==M).length}
 eq('33 取らなかった月は相手の手に来にくい（重み0.4で2割以上減る）',b<a*.8,true);}

// ── 配り：枚数が合う。場に同じ月4枚なら先手の5点で終わる（한게임）──
{let fc=null;for(let i=0;i<20000;i++){const S=deal(i%2,1);if(S.hands[0].length+S.hands[1].length+S.floor.length+S.deck.length+S.caps[0].length+S.caps[1].length!=50)throw new Error('枚数');
 const f4=cntM(S.floor).includes(4),h4=S.hands.some(h=>cntM(h).includes(4));if((f4||h4)!=(S.phase=='over'))throw new Error('場・手の4枚と終わりが合わない');if(f4&&!fc)fc=S}
 eq('32 配り2万回：50枚（보너스패2枚入り）・場に同じ月4枚なら先手の5点で終わる',fc&&[fc.res.w==fc.first,fc.res.pay],[true,5]);}
// 総統（한게임 [H4]）：配りで手に同じ月4枚なら10点でその場で終わり（選べない）。両方なら선（先手）の勝ち。続けられるのは보너스패で4枚になった時だけ
// 配りを決める乱数：deal の shuf（後ろから入れ替え）が、並び d をそのまま作る値を順に返す
const order=d=>{const a=[...Array(50).keys()],r=[];for(let i=49;i>0;i--){const j=a.indexOf(d[i]);r.push((j+.5)/(i+1));[a[i],a[j]]=[a[j],a[i]]}let k=0;return()=>r[k++]};
const lay=(h0,h1,fl)=>{const u=new Set([...h0,...h1,...fl]);return order([...h0,...h1,...fl,...[...Array(50).keys()].filter(x=>!u.has(x))])};
{const H0=[0,1,2,3,8,12,16,20,24,28],H1=[9,13,17,21,25,29,33,37,41,45],F=[10,14,18,22,26,30,34,38];
 const a=deal(1,1,lay(H0,H1,F)),b=deal(0,2,lay(H0,H1,F));
 eq('34 配りで手に同じ月4枚：10点でその場で終わり（後手でも）',[a.hands[0].slice(0,4),a.phase,a.res.w,a.res.pay,b.res.pay],[[0,1,2,3],'over',0,10,20]);
 const H1b=[4,5,6,7,9,13,17,21,25,29],c=deal(1,1,lay(H0,H1b,F)),d=deal(0,1,lay(H0,H1b,F));
 eq('34b 両方が総統なら선（先手）の勝ち',[c.res.w,d.res.w,c.res.pay],[1,0,10]);}
{const S=mk({h0:[0,1,2,48,8],fl:[30],dk:[40,3]});step(S,{c:48});
 eq('34c 보너스패で引いて4枚になった時だけ選べる（총통・들고치기）',[S.phase,S.turn,so(S.hands[0])],['chong',0,[0,1,2,3,8]]);
 E.chong(S,false);eq('34d 続ける（들고치기）なら同じ人がもう一度出す',[S.phase,S.turn],['play',0]);
 S.hands[0].push(48);step(S,{c:48});eq('34e 一度続けた4枚では、もう聞かない',S.phase,'play');}
{const S=mk({h0:[0,1,2,48,8],fl:[30],dk:[40,3]});step(S,{c:48});E.chong(S,true);
 eq('34f 보너스패の後の총통で上がる：10点',[S.phase,S.res.w,S.res.pay],['over',0,10]);}

// ── 보너스패（한게임 신맞고）：48＝2피、49＝3피 ──
const isB=c=>c>=48;
{const S=mk({h0:[48,0],fl:[4],dk:[44,10],c1:[2,3]});step(S,{c:48});
 eq('B1 手札の2피を出す：取り札へ・相手のかす1枚・山の上を1枚手に・番はそのまま',[so(S.caps[0]),S.caps[1],so(S.hands[0]),S.deck,S.turn,S.phase,S.floor,S.tn],[[2,48],[3],[0,10],[44],0,'play',[4],[0,0]]);}
{const S=mk({h0:[48,0],dk:[44,10],c1:[49,43]});step(S,{c:48});
 eq('B2 かすは小さい方からもらう（쌍피が先、3피は最後）',[so(S.caps[0]),S.caps[1]],[[43,48],[49]]);}
{const S=mk({h0:[0],fl:[1,8],dk:[44,9,49]});step(S,{c:0});
 eq('B3 山から3피をめくる：取り札へ入り、もう1枚めくる',[so(S.caps[0]),S.floor,S.deck],[[0,1,8,9,49],[],[44]]);}
{const S=mk({h0:[17,1],fl:[16],dk:[46,18,48]});step(S,{c:17});
 eq('B4 ポクの時のめくった보너스は場に残る（pb）',[so(S.floor),S.caps[0],S.pb],[[16,17,18],[],{4:[48]}]);
 S.turn=1;S.hands[1]=[19];S.deck=[46,44];step(S,{c:19});
 eq('B5 そのポクを取った人が보너스も一緒に取る',[so(S.caps[1]),S.pb],[[16,17,18,19,48],{}]);}
{const S=mk({h0:[0],fl:[16,17,18,8],dk:[19],ppk:{4:1},pb:{4:[49]}});step(S,{c:0});
 eq('B6 めくってポクを取った時も보너스を一緒に取る',[so(S.caps[0]),S.pb],[[16,17,18,19,49],{}]);}
{let hit=0;for(let i=0;i<3000;i++){const S=deal(i%2,1);if(S.floor.some(isB)||S.floor.length!=8)throw new Error('場に보너스／8枚でない');
  if(S.caps[1-S.first].length)throw new Error('後手が取った');if(S.caps[S.first].some(isB))hit++}
 eq('B7 最初の場の보너스は先手が取り、場は山の上から足して8枚',hit>0,true);}
eq('B8 点：2피・3피はかす2枚・3枚分（5枚＋2＋3＝10枚分で1点）',[pts([48,49,2,3,6,7,10]).np,pts([48,49,2,3,6,7,10]).sum],[10,1]);
{const K=[2,3,6,7,10,11,14,15,18,19];
 eq('B9 피박：相手のかすが보너스込みで7枚分なら×2、8枚分なら付かない',[settle(mk({c0:K,c1:[48,49,22,23]}),0).pay,settle(mk({c0:K,c1:[48,49,22,23,26]}),0).pay],[2,1]);}
{const S=mk({h0:[0,1,48],fl:[2,8],dk:[44,45,46,47]});
 eq('B10 CPU は보너스を持っていたら先に出す（4段とも）',[0,1,2,3].map(lv=>aiAct(S,lv,Math.random)),[0,1,2,3].map(()=>({c:48})));}
// ── 2장 폭탄（한게임の수류탄）：場に同じ月2枚・手に残り2枚 → 2枚まとめて出して4枚、かす1枚、倍なし、めくるだけ1回 ──
{const S=mk({h0:[20,21,4],fl:[22,23,8],dk:[30],c1:[2,3]});const A=acts(S);
 eq('C1 2장 폭탄：場に同じ月2枚・手に残り2枚なら爆弾を選べる',A.filter(a=>a.bomb).map(a=>mo(a.c)),[5]);
 step(S,A.find(a=>a.bomb));
 eq('C2 2장 폭탄：2枚出して4枚取り・かす1枚・倍なし・めくるだけ1回',[so(S.caps[0]),S.caps[1],S.bomb[0],S.dummy[0],S.ev,S.hands[0]],[[2,20,21,22,23],[3],0,1,['폭탄'],[4]]);}
{const S=mk({h0:[20,21,24,25,26],fl:[22,23,27],dk:[30,31,34]});const A=acts(S);
 eq('C3 3장 폭탄は今のまま（×2・めくるだけ2回）、2장と並んで選べる',A.filter(a=>a.bomb).map(a=>mo(a.c)).sort(),[5,6]);
 step(S,A.find(a=>a.bomb&&mo(a.c)==6));eq('C3b 3장 폭탄：倍1回・めくるだけ2回',[S.bomb[0],S.dummy[0]],[1,2]);}
{const S=mk({h0:[20,21],fl:[22,23,8],dk:[30,31,34]});
 eq('C4 CPU も2장 폭탄を選ぶ（中級〜達人）',[1,2,3].map(lv=>!!aiAct(S,lv,Math.random).bomb),[true,true,true]);}
// ── 첫따닥（한게임 [H2]「첫 따닥의 경우는 7점에 해당하는 금액을 상대방에게서 우선 받습니다」）。「最初」は첫뻑と同じく自分の最初の番と読む（未確認）──
{const S=mk({h0:[20,0],fl:[21,22,8],dk:[30,23],c1:[2,3]});S.bon=[0,0];step(S,{c:20,pick:21});
 eq('E1 첫따닥：自分の最初の番の따닥で相手から7点（따닥の4枚・かす1枚は別に）',[so(S.caps[0]),S.ev,S.score,S.bon],[[2,20,21,22,23],['따닥','첫따닥'],[7,-7],[7,0]]);}
{const S=mk({h0:[20,0],fl:[21,22,8],dk:[30,23],c1:[2,3],tn:[1,1]});S.bon=[0,0];step(S,{c:20,pick:21});
 eq('E2 2番目の番からの따닥は7点なし',[S.ev,S.score],[['따닥'],[0,0]]);}
{const S=mk({h0:[17,1],fl:[16],dk:[46,18],pk:[1,0],tn:[1,1]});S.bon=[0,0];step(S,{c:17});
 eq('E3 2연뻑：最初の2番続けてのポクで14点',[S.ev,S.score],[['뻑','연뻑'],[14,-14]]);}
{const S=mk({h0:[17,1],fl:[16],dk:[46,18],pk:[1,0],tn:[2,2]});S.bon=[0,0];step(S,{c:17});
 eq('E4 飛び飛びの2回目のポクは点なし',[S.ev,S.score],[['뻑'],[0,0]]);}
console.log(`\n手で作った例 ${n} 件すべて一致`);

// ── 最後まで打って壊れないか・段の強さ ──
// CPU の乱数は「配りの種＋何手目か」で決める。席を入れ替えた2局で同じ局面なら同じ乱数になり、運の散らばりが減る（平均は変わらない）
function play(lv,first,rnd,seed){
 const S=deal(first,1,rnd);S.score=[0,0];let k=0;
 while(S.phase!='over'){
  if(++k>200)throw new Error('終わらない');
  const p=S.turn,r=seed==null?Math.random:rng(seed*1009+k);
  if(S.phase=='chong'){E.chong(S,true);continue}
  if(S.phase=='gk'){E.gkPick(S,E.aiGk(S));continue}
  if(S.phase=='go')goStop(S,aiGo(S,lv[p],r));
  else if(S.phase=='pick2')pick2(S,aiPick(S,lv[p],r));
  else{const A=acts(S),a=aiAct(S,lv[p],r);if(!A.some(x=>JSON.stringify(x)==JSON.stringify(a)))throw new Error('できない手');step(S,a,null)}
  const all=[...S.hands[0],...S.hands[1],...S.floor,...S.deck,...S.caps[0],...S.caps[1],...Object.values(S.pb||{}).flat(),...(S.pend?[...S.pend.take,S.pend.f]:[])];
  if(all.length!=50||new Set(all).size!=50)throw new Error('札の数が合わない '+all.length);if(S.floor.some(isB))throw new Error('場に보너스패');
 }
 return S.score;
}
{let hit=0,ok=1;for(let g=0;g<300&&hit<3;g++){const S=deal(g%2,1,Math.random);S.score=[0,0];let k=0;
 while(S.phase!='over'&&++k<200){const p=S.turn;if(S.phase=='chong'){E.chong(S,true);continue}
  if(S.phase=='gk'){hit++;const c=E.aiGk(S);E.gkPick(S,c);if(S.gk[p]!==c||S.phase=='gk')ok=0;if(best(S.caps[p],c).sum!=best(S.caps[p],S.gk[p]).sum)ok=0;continue}
  if(S.phase=='go')goStop(S,aiGo(S,0,Math.random));else if(S.phase=='pick2')pick2(S,aiPick(S,0,Math.random));else step(S,aiAct(S,0,Math.random),null)}}
 eq('47 국진：点が出た所で数え方を選ぶ（gk）→ 選んだ数え方が局の終わりまで残る',[hit>0,ok],[true,1])}
// 配りを決める乱数（同じ配りで席を入れ替えて2局打ち、配りの運を打ち消す）
var rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const LVN=['初級','中級','上級','達人'];
const N=+(process.argv[2]||0),SEED=+(process.argv[5]||1);
// N組（2N局）。a の1局あたりの点の平均と95%の幅、勝ち越した組の数
const vs=(a,b)=>{const xs=[];let w=0,l=0;const t=Date.now();
 for(let i=0;i<N;i++){const f=i%2,s1=play([a,b],f,rng(SEED*100003+i),SEED*100003+i)[0],s2=play([b,a],f,rng(SEED*100003+i),SEED*100003+i)[1];xs.push((s1+s2)/2);w+=(s1>0)+(s2>0);l+=(s1<0)+(s2<0)}
 const m=xs.reduce((x,y)=>x+y,0)/N,sd=Math.sqrt(xs.reduce((x,y)=>x+(y-m)**2,0)/(N-1)),h=1.96*sd/Math.sqrt(N);
 console.log(`${LVN[a]} 対 ${LVN[b]}：${N}組${2*N}局、1局あたり ${m.toFixed(2)} 点（95%の幅 ${(m-h).toFixed(2)}〜${(m+h).toFixed(2)}）、勝ち ${w} 負け ${l}（${((Date.now()-t)/1000).toFixed(0)}秒）`)};
if(N&&process.argv[6]=='json'){const a=+process.argv[3],b=+process.argv[4],xs=[];for(let i=0;i<N;i++){const f=i%2,r=SEED*100003+i;xs.push((play([a,b],f,rng(r),r)[0]+play([b,a],f,rng(r),r)[1])/2)}console.log(JSON.stringify(xs))} // 並列で回す test/matgo-par.js から
else if(N){if(process.argv[3]!=null)vs(+process.argv[3],+process.argv[4]);else{vs(1,0);vs(2,1);vs(3,2)}}
