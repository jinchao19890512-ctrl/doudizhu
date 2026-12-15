// ブラックジャック（blackjack.html）の芯を node で確かめる。使い方：node test/blackjack.js [ハウスエッジを見るハンド数（既定 200万）]
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','blackjack.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const B=new Function(L+';return{N,tot,isBJ,newGame,startHand,placeBet,insure,act,legal,dealerStep,basic,cpuAct,cpuBet,cpuIns,tcount,hilo,lvMoves}')();
const{N,tot,isBJ,newGame,startHand,placeBet,insure,act,legal,dealerStep,basic,cpuAct,cpuBet,cpuIns}=B;
const id=s=>{const r='23456789TJQKA'.indexOf(s[0]);if(r<0)throw s;return r*4+'SHCD'.indexOf(s[1]||'S')};
const H=s=>s.split(' ').map(id);
let ng=0,n=0;const ok=(c,m)=>{n++;if(!c){ng++;console.log('NG',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)==JSON.stringify(b),m+' 期待 '+JSON.stringify(b)+' 実際 '+JSON.stringify(a));

// 1) 点数（A は 1 か 11）
const T=[['AS 6H',17,true],['AS 6H TD',17,false],['AS AH',12,true],['AS AH 9C',21,true],['KS QH',20,false],['AS KH',21,true],
 ['AS 5H 5C',21,true],['TS 6H AC AD',18,false],['AS AH AC AD 7S',21,true],['5S 5H KC 2D',22,false],['AS AH TC',12,false]];
for(const[s,t,soft]of T)eq(tot(H(s)),{t,soft},'点数 '+s);
ok(isBJ(H('AS KH'))&&!isBJ(H('AS 5H 5C'))&&!isBJ(H('TS 6H 5C')),'ブラックジャックは最初の2枚の 21 だけ');
console.log('点数：',ng?'NG あり':'OK','（'+T.length+' 手）');

// 2) 1ハンドを札の順を決めて回す。cards は配る順（自分1枚目、ディーラー表、自分2枚目、ディーラー伏せ、以降引く順）
function run(cards,acts,o={}){
 const S=newGame(1,0,Array(N).fill(1000));
 startHand(S,[1,0,0,0,0]);
 S.shoe=H(cards).reverse();
 placeBet(S,0,o.bet||100);
 if(S.phase=='ins')insure(S,0,!!o.ins);
 for(const a of acts){ok(act(S,0,a),'できる手 '+a+' '+cards);}
 while(S.phase=='dealer')dealerStep(S);
 ok(S.phase=='over','終わっている '+cards);
 return{net:S.res.net[0],r:S.res.r[0],chips:S.chips[0],dl:S.dl.length,S};
}
const P=[
 // [説明, 札, 手, 期待の増減, 期待の結果, オプション]
 ['ブラックジャック 3:2','AS TD KH 7C',[],150,['bj']],
 ['両方ブラックジャック（インシュランスなし）は引き分け','AS AD KH KC',[],0,['push']],
 ['ブラックジャックでインシュランス（イーブンマネー）、ディーラーも BJ','AS AD KH KC',[],100,['push'],{ins:1}],
 ['インシュランスが外れ、19 対 ソフト17 で勝ち','TS AD 9H 6C',['s'],50,['win'],{ins:1}],
 ['表 10 でディーラー BJ を確かめ、すぐ負け','TS KD 9H AC',[],-100,['lose']],
 ['ダブルで 21、勝ち','5S TD 6H 7C TC',['d'],200,['win']],
 ['ダブルで 13、負け','5S TD 6H 8C 2C',['d'],-200,['lose']],
 ['8・8 をスプリット、片方はダブル（20）・片方 18、17 に2勝','8S TD 8H 7C 3S TH 9C',['p','d','s'],300,['win','win']],
 ['A・A をスプリット：A+K は 21 だがブラックジャックではない（ディーラー 21 と引き分け）','AS 6D AH TC KS 9H 5C',['p'],-100,['push','lose']],
 ['A・A をスプリット、ディーラーがバーストして2勝','AS 6D AH TC KS 2H TD',['p'],200,['win','win']],
 ['サレンダーで半分戻る','TS TD 6H 7C',['r'],-50,['sur']],
 ['バースト（ディーラーは引かない）','TS TD 6H 6C TH',['h'],-100,['bust']],
 ['同じ点は引き分け','TS TD 8H 8C',['s'],0,['push']],
 ['ディーラーはソフト17で止まる（引き分け）','TS 6D 7H AC',['s'],0,['push']],
 ['ディーラーはソフト16なら引く（5+A+10+4＝20 で負け）','TS 5D 9H AC TS 4H',['s'],-100,['lose']],
 ['3枚で 21 は普通の勝ち','5S TD 6H 9C TH',['h'],100,['win']],
 ['ディーラーがバースト','TS 6D 8H TC 9S',['s'],100,['win']],
 ['スプリット後の手が片方バースト・片方勝ち','9S 6D 9H TC 7S TH TC TD',['p','h','s'],0,['bust','win']],
 ['8・8 を分け直して3手（18 勝ち・17 引き分け・11 から 21 勝ち）','8S TD 8H 7C 8C 3S TH 9C TD',['p','p','s','s','h'],200,['win','push','win']],
];
let np=0;
for(const[m,c,a,net,r,o]of P){const x=run(c,a,o);eq([x.net,x.r],[net,r],m);eq(x.chips,1000+net,'持ちチップ '+m);np++}
const d=run('TS TD 6H 6C TH',['h']);eq(d.dl,2,'全員バーストならディーラーは伏せ札を開くだけ');
// できない手は断る
{const S=newGame(1,0,Array(N).fill(1000));startHand(S,[1,0,0,0,0]);S.shoe=H('9S 6D 8H TC 2C').reverse();placeBet(S,0,100);
 eq(legal(S,0),{dbl:true,split:false,sur:true},'最初の2枚でできること');act(S,0,'h');eq(legal(S,0),{dbl:false,split:false,sur:false},'3枚目からはダブル・サレンダー不可');
 ok(!act(S,0,'d'),'3枚でダブルは断る')}
{const S=newGame(1,0,[100,1000,1000,1000,1000]);startHand(S,[1,0,0,0,0]);S.shoe=H('8S 6D 8H TC').reverse();placeBet(S,0,100);eq(legal(S,0).split,false,'チップが足りなければスプリット不可')}
{const S=newGame(1,0,Array(N).fill(1000));startHand(S,[1,0,0,0,0]);S.shoe=H('8S TD 8H 7C 8C 2S 8D 2H 8S 3C').reverse();placeBet(S,0,100);
 act(S,0,'p');act(S,0,'p');ok(legal(S,0).split,'3手でも同じ点数ならまだ分けられる');act(S,0,'p');eq([S.hands[0].length,legal(S,0).split],[4,false],'4手になったらもう分けない')}
{const S=newGame(1,0,Array(N).fill(1000));startHand(S,[1,0,0,0,0]);S.shoe=H('AS TD AH 7C AC 5S').reverse();placeBet(S,0,100);
 act(S,0,'p');eq([S.hands[0].length,S.phase],[2,'dealer'],'A は分け直さない（1枚ずつで終わり）')}
console.log('配当・スプリット・ダブル：',ng?'NG あり':'OK','（手で作った例 '+np+' 件）');

// 3) 基本戦略の抜き取り
const two={dbl:true,split:true,sur:true},no={dbl:false,split:false,sur:false};
const BS=[['TS 6H','TD',two,'r'],['TS 4H 2C','TD',no,'h'],['AS 7H','3D',two,'d'],['AS 4H 3C','3D',no,'s'],['AS 7H','9D',two,'h'],['8S 8H','AD',two,'p'],
 ['9S 9H','7D',two,'s'],['9S 9H','8D',two,'p'],['6S 5H','AD',two,'h'],['6S 5H','TD',two,'d'],['TS 2H','4D',two,'s'],['TS 2H','2D',two,'h'],['5S 5H','9D',two,'d'],
 ['TS TH','6D',two,'s'],['AS AH','TD',two,'p'],['AS 6H','2D',two,'h'],['AS 6H','3D',two,'d'],['4S 4H','5D',two,'p'],['4S 4H','5D',{dbl:true,split:false,sur:false},'h'],['9S 8H','AD',two,'s'],['AS 8H','6D',two,'s']];
for(const[c,u,l,a]of BS)eq(basic(H(c),id(u),l),a,'基本戦略 '+c+' 対 '+u);
// 席ごとの段：16 対 10（3枚）で中級・上級はヒット、カウントが高ければ達人はスタンド
{const S=newGame([2,1,2,3,2],0,Array(N).fill(1000));startHand(S,[1,1,1,1,0]);S.shoe=H('TS 9H 4D 2C TD 5S 3H 4C 5C 6C 2D 8D 2H 7S 7D').reverse();for(const p of[0,1,2,3])placeBet(S,p,100);
 S.hands[1][0].c=H('TS 4H 2C');S.hands[2][0].c=H('TS 4H 2C');S.hands[3][0].c=H('TS 4H 2C');S.dl=H('TD 7C');S.rc=20;
 S.tp=1;S.th=0;eq(cpuAct(S,1),'h','席1 中級は 16 対 10 でヒット');S.tp=2;eq(cpuAct(S,2),'h','席2 上級は 16 対 10 でヒット');S.tp=3;eq(cpuAct(S,3),'s','席3 達人はカウントが高いと 16 対 10 でスタンド');
 eq(B.lvMoves(S,3,'play').slice(1),['h','h','s'],'人の手番で各段の手（中級・上級・達人）');eq(B.lvMoves(S,3,'bet'),[50,50,50,150],'各段の賭け額（達人だけカウントで変わる）');eq(cpuBet(S,3),150,'達人はカウントが高いと 150');ok(cpuIns(S,3)&&!cpuIns(S,2),'インシュランスは達人だけ（TC 3 以上）')}
// 段ごとの手：cs 対 表 u を、トゥルーカウント tc（rc を残り枚数に合わせて作る）で打たせる
function lvAct(lv,cs,u,tc=0){
 const S=newGame(lv,0,Array(N).fill(1000));startHand(S,[1,0,0,0,0]);S.shoe=Array(312).fill(id('5S'));placeBet(S,0,100);
 S.phase='play';S.tp=0;S.th=0;S.hands[0]=[{c:H(cs),b:100}];S.dl=[id(u),id('5S')];S.rc=tc*S.shoe.length/52;return cpuAct(S,0);
}
const LVT=[
 // [段, 手, 表, TC, 期待, 説明]
 [1,'AS 7H','3D',0,'s','中級はソフト18をダブルしない'],[2,'AS 7H','3D',0,'d','上級はソフト18 対 3 でダブル'],
 [1,'9S 9H','5D',0,'s','中級は 9・9 を分けない'],[1,'8S 8H','TD',0,'p','中級も 8・8 は分ける'],[1,'TS 6H','TD',0,'h','中級はサレンダーしない'],
 [1,'6S 5H','9D',0,'d','中級もハード 11 はダブル'],[1,'TS 2H','4D',0,'s','中級：ハード 12 対 4 はスタンド'],
 [3,'TS 4H','TD',3,'r','達人：14 対 10 は TC+3 でサレンダー'],[3,'TS 4H','TD',2,'h','達人：14 対 10 は TC+2 ならヒット'],
 [3,'TS 5H','TD',-1,'h','達人：15 対 10 は TC 0 未満ならヒット'],[3,'TS 5H','AD',1,'r','達人：15 対 A は TC+1 でサレンダー'],
 [3,'TS TH','6D',4,'p','達人：10・10 対 6 は TC+4 で分ける'],[3,'TS TH','5D',4,'s','達人：10・10 対 5 は TC+4 では分けない'],
 [3,'6S 5H','AD',1,'d','達人：11 対 A は TC+1 でダブル'],[3,'TS 2H','4D',-1,'h','達人：12 対 4 は TC 0 未満ならヒット'],
 [3,'TS 3H','2D',-2,'h','達人：13 対 2 は TC−1 未満ならヒット'],[3,'TS 6H','TD',-1,'r','達人：16 対 10 は表どおりサレンダー'],
 [3,'8S 8H','TD',5,'p','達人：8・8 は降りずに分ける'],[3,'AS 7H','9D',5,'h','達人：ソフト18 対 9 は指数なしで表どおり'],
 [3,'AS 8H','6D',1,'d','達人：A8 対 6 は TC+1 でダブル'],[3,'AS 8H','6D',0,'s','達人：A8 対 6 は TC 0 ならスタンド'],
 [3,'AS 8H','4D',3,'d','達人：A8 対 4 は TC+3 でダブル'],[3,'AS 8H','4D',2,'s','達人：A8 対 4 は TC+2 ならスタンド'],
 [3,'AS 8H','5D',1,'d','達人：A8 対 5 は TC+1 でダブル'],[3,'AS 6H','2D',1,'d','達人：A6 対 2 は TC+1 でダブル'],[3,'AS 6H','2D',0,'h','達人：A6 対 2 は TC 0 ならヒット'],
 [2,'AS 8H','6D',5,'s','上級：A8 対 6 はカウントを見ずスタンド'],
];
// 表示：スプリットした手の A＋10 は「21」（BJ にしない）。ttx は画面側なので行を抜き出して試す
{const ttx=new Function('tot','isBJ',src.match(/const ttx=.*/)[0]+';return ttx')(tot,isBJ);eq(ttx(H('AS KH')),'BJ','最初の2枚の A＋K は BJ');eq(ttx(H('AS KH'),1),'21','A・A を分けて A＋K は 21 と表示')}
for(const[lv,c,u,tc,a,m]of LVT)eq(lvAct(lv,c,u,tc),a,m);
{let h=0,s0=0;for(let i=0;i<2000;i++){const x=lvAct(0,'TS 3H','TD');x=='h'?h++:s0++}ok(h>1200&&h<1470&&s0>0,'初級は 13 を勘で引いたり止めたり（約 2/3 引く） '+h)}
console.log('基本戦略：',ng?'NG あり':'OK','（'+BS.length+' 手）');

// 4) 回す：席 act の CPU が段 lv で打つ。edge＝損した額÷最初に賭けた額
function sim(hands,lv,seats=1,check){
 const S=newGame(lv,0,Array(N).fill(1e12)),act=ALL5.map(i=>i<seats);let net=0,wag=0,sq=0,c0=0;
 for(let h=0;h<hands;h+=seats){
  if(check)c0=S.chips.reduce((a,b)=>a+b,0);
  startHand(S,act);
  const bets=[];for(let p=0;p<seats;p++){const b=cpuBet(S,p);bets.push(b);placeBet(S,p,b)}
  if(S.phase=='ins')for(let p=0;p<seats;p++)insure(S,p,cpuIns(S,p));
  while(S.phase=='play')if(!act_(S))throw'動けない';
  while(S.phase=='dealer')dealerStep(S);
  for(let p=0;p<seats;p++){const x=S.res.net[p];net+=x;wag+=bets[p];sq+=x*x}
  if(check){const c1=S.chips.reduce((a,b)=>a+b,0);if(c1-c0!=S.res.net.reduce((a,b)=>a+b,0))throw'チップが合わない';
   for(let p=0;p<seats;p++)if(S.res.net[p]!=S.res.win[p]-S.put[p])throw'増減が合わない'}
 }
 const m=net/wag,se=Math.sqrt(sq/hands-(net/hands)**2)/Math.sqrt(hands)/(wag/hands);
 return{m,se,avg:wag/hands,ph:net/hands,phse:Math.sqrt(sq/hands-(net/hands)**2)/Math.sqrt(hands)};
}
const ALL5=[...Array(N).keys()];
const act_=S=>act(S,S.tp,cpuAct(S,S.tp));
sim(200000,3,5,true);console.log('5席・達人で20万ハンド：持ちチップの合計と増減が毎ハンド一致 OK');
// 靴を最後まで数えるとランニングカウントは 0
{const S=newGame(1,0);startHand(S,[1,0,0,0,0]);let rc=0;for(const c of S.shoe)rc+=B.hilo(c);eq(rc,0,'ハイロー法で6デッキを全部数えると 0')}
console.log('確かめ：',n,'件中 NG',ng);
if(process.argv[2]==='0'){process.exitCode=ng?1:0;return}
const M=+process.argv[2]||2e6;
const pct=x=>(x*100).toFixed(3)+'%';
// 4段の強さ：賭けた額あたり（m）と1ハンドあたり（ph）の収支。95% の幅（±1.96×標準誤差）が隣の段と重ならないこと
const NM=['初級（勘）','中級（表の一部）','上級（基本戦略・定額 50）','達人（基本戦略＋ハイロー法・賭け 10〜150）'],RS=[];
for(const lv of[0,1,2,3]){
 const t=Date.now(),r=sim(M,lv);RS.push(r);
 console.log(`${NM[lv]}：${M.toLocaleString()} ハンド、賭けた額あたり ${pct(r.m)} ± ${pct(1.96*r.se)}、1ハンドあたり ${r.ph.toFixed(3)} ± ${(1.96*r.phse).toFixed(3)} チップ（平均の賭け ${r.avg.toFixed(1)}、${((Date.now()-t)/1000).toFixed(1)}秒）`);
}
for(let lv=1;lv<4;lv++){const a=RS[lv-1],b=RS[lv];
 console.log(`${NM[lv]} ＞ ${NM[lv-1]}：賭けた額あたり ${b.m-1.96*b.se>a.m+1.96*a.se?'重ならない':'重なる'}、1ハンドあたり ${b.ph-1.96*b.phse>a.ph+1.96*a.phse?'重ならない':'重なる'}`)}
process.exitCode=ng?1:0;
