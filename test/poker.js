// テキサスポーカー（poker.html）の芯を node で確かめる。使い方：node test/poker.js [段の強さを見るハンド数]
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','poker.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const P=new Function(L+';return{ev,cat,hname,best5,pots,settle,shows,newGame,startHand,legal,act,nextStreet,aiAct,equity,N,BUY,BB}')();
const{ev,hname,pots,settle,newGame,startHand,legal,act,nextStreet,aiAct,N,BUY}=P;
const id=s=>'23456789TJQKA'.indexOf(s[0])*4+'SHCD'.indexOf(s[1]);
const H=s=>s.split(' ').map(id);
let ng=0;const ok=(c,m)=>{if(!c){ng++;console.log('NG',m)}};
const eq=(a,b,m)=>ok(JSON.stringify(a)==JSON.stringify(b),m+' 期待 '+JSON.stringify(b)+' 実際 '+JSON.stringify(a));

// 1) 役の判定：強い順に並べた手が、その順に強いこと・名前が合うこと
const ladder=[
 ['AS KS QS JS TS 2D 3C','ロイヤルストレートフラッシュ'],
 ['9H 8H 7H 6H 5H KC KD','ストレートフラッシュ'],
 ['5D 4D 3D 2D AD KS KH','ストレートフラッシュ'],      // 5 が上の A-5（一番弱いストレートフラッシュ）
 ['QS QH QC QD 5S 5H 5C','フォーカード'],
 ['KS KH KD 8C 8S 2D 3C','フルハウス'],
 ['KS KH KD 7C 7S 7D 3C','フルハウス'],                // スリーカードが2組でも K と 7 のフルハウス
 ['QS QH QD AC AS 2D 3C','フルハウス'],
 ['AD JD 8D 6D 3D 2D KS','フラッシュ'],
 ['KD JD 8D 6D 3D AS AH','フラッシュ'],
 ['AS KH QC JD TS 2D 3C','ストレート'],
 ['TS 9H 8C 7D 6S 2D 2C','ストレート'],
 ['6S 5H 4C 3D 2S AD AC','ストレート'],                // A-2-3-4-5 より 2-6 が強い
 ['5S 4H 3C 2D AS KD QC','ストレート'],
 ['7S 7H 7D KC 2S 9D 4C','スリーカード'],
 ['JS JH 4C 4D AS 2C 3H','ツーペア'],
 ['JS JH 4C 4D 3S 3C 2H','ツーペア'],                  // 3組あれば上の2組＋残りの一番強い札
 ['AH AC 9S 7D 3H 2C 4S','ワンペア'],
 ['AS QD 8H 5C 3S 2D 9H','ハイカード'],
 ['AS QD 8H 5C 3S 2D 7H','ハイカード']];
const vs=ladder.map(([s])=>ev(H(s)));
ladder.forEach(([s,n],i)=>{eq(hname(vs[i]),n,'役名 '+s);if(i)ok(vs[i]<vs[i-1],'強さの順 '+ladder[i-1][0]+' > '+s)});
// 同じ強さ（使う5枚が同じ）なら同じ値
eq(ev(H('AS KD 9H 9C 4S 3D 2C')),ev(H('AH KC 9D 9S 4C 3H 2D')),'マーク違いは同じ強さ');
eq(ev(H('TS 9H 8C 7D 6S 2D 2C'))==ev(H('TS 9H 8C 7D 6S AD KC')),true,'ストレートは上の数字だけで比べる');
ok(ev(H('QS QH QC QD AS 2C 3H'))>ev(H('QS QH QC QD KS KC KH')),'フォーカードの残り1枚は一番強い札');
eq(P.best5(H('AS 2H 3C 4D 5S KD QC')).sort((a,b)=>a-b),H('AS 2H 3C 4D 5S').sort((a,b)=>a-b),'役に使う5枚');
console.log('役の判定：',ng?'NG あり':'OK','（'+ladder.length+' 手を強い順に照合）');

// 2) ポットの分け方（手で作った例）
const F=Array(N).fill(false);
eq(pots([100,100,100,0,0,0],F),[{amt:300,el:[0,1,2],u:false}],'全員同じ額');
eq(pots([50,200,200,0,0,0],F),[{amt:150,el:[0,1,2],u:false},{amt:300,el:[1,2],u:false}],'1人が50でオールイン');
eq(pots([50,200,300,100,0,0],[false,false,false,true,false,false]),[{amt:200,el:[0,1,2],u:false},{amt:350,el:[1,2],u:false},{amt:100,el:[2],u:true}],'降りた人の分も入る・上乗せは本人だけ');
eq(pots([30,60,100,100,100,20],[false,false,false,false,true,true]),[{amt:170,el:[0,1,2,3],u:false},{amt:120,el:[1,2,3],u:false},{amt:120,el:[2,3],u:false}],'オールインが2人');
eq(pots([500,300,200,0,0,0],[false,true,false,true,true,true]),[{amt:600,el:[0,2],u:false},{amt:200,el:[0],u:false},{amt:200,el:[0],u:true}],'降りた人がオールインより上に積んだ分は取った分（戻る分に入れない）');
// settle：役と配り先
const mk=(hole,board,put,fold,dealer=0)=>{const S={hole:hole.map(H),board:H(board),put,fold:fold||Array(N).fill(false),chips:Array(N).fill(0),dealer};return S};
const X='2C 3C';
let S=mk(['AS AH','KS KH','QS QH',X,X,X],'AD 7C 8D 9S 2H',[50,200,200,0,0,0],[false,false,false,true,true,true]);
let R=settle(S);eq(R.win,[150,300,0,0,0,0],'一番強い人が小さいオールイン：メインはAA、サイドはKK');
S=mk(['KS KH','AS AH','QS QH',X,X,X],'AD 7C 8D 9S 2H',[50,200,200,0,0,0],[false,false,false,true,true,true]);
eq(settle(S).win,[0,450,0,0,0,0],'大きく賭けた人が一番強ければ全部');
S=mk(['AS 3H','AH 4D','KS KD',X,X,X],'AD KC 7H 7S 2C',[100,100,100,0,0,0],[false,false,false,true,true,true]);
eq(settle(S).win,[0,0,300,0,0,0],'K のフルハウスが A のツーペアに勝つ');
S=mk(['2S 3H','4H 5D','6S 8D',X,X,X],'AD KC QH JS TC',[100,100,100,0,0,0],[false,false,false,true,true,true],0);
eq(settle(S).win,[100,100,100,0,0,0],'場のストレートで3人山分け');
S=mk(['2S 3H','4H 5D',X,X,X,'6S 8D'],'AD KC QH JS TC',[55,55,0,0,0,55],[false,false,true,true,true,false],4);
eq(settle(S).win,[55,55,0,0,0,55],'3人で165を山分け');
S=mk(['2S 3H','4H 5D',X,X,X,X],'AD KC QH JS TC',[50,50,5,0,0,0],[false,false,true,true,true,true],1);
eq(settle(S).win,[53,52,0,0,0,0],'105 を2人で分け、端数1はディーラー（席1）の左から近い席0へ');
S=mk(['2S 3H','4H 5D',X,X,X,X],'AD KC QH JS TC',[55,50,0,0,0,0],[false,false,true,true,true,true],1);
eq(settle(S).win,[55,50,0,0,0,0],'受けてもらえなかった上乗せ5は本人に戻る');
S=mk(['AS AH','KS KH',X,X,X,X],'2D 7C 8D 9S 3H',[300,120,20,10,0,0],[false,true,true,true,true,true]);
R=settle(S);eq([R.win[0],R.sd],[450,false],'ほかが全員降りたら全部もらう（見せない）');
// ショーダウンの順（TDA 18-A）：リバーで最後に攻めた人から、無ければボタンの左から。前の人に負ける手は伏せる。オールインがいれば全員見せる
const sv=[10,30,20,0,0,0],sl=[false,false,false,true,true,true];
eq(P.shows({fold:sl,dealer:5,la:null},sv,false),[true,true,false,false,false,false],'賭けなし：ボタンの左（席0）から。席2は席1に負けるので伏せる');
eq(P.shows({fold:sl,dealer:5,la:[3,2]},sv,false),[false,true,true,false,false,false],'リバーで席2が賭けた：席2から。席0は伏せる');
eq(P.shows({fold:sl,dealer:5,la:[2,2]},sv,false),[true,true,false,false,false,false],'ターンの賭けは数えない');
eq(P.shows({fold:sl,dealer:5,la:null},sv,true),[true,true,true,false,false,false],'オールインがいれば全員見せる');
// 足りないオールインが重なったとき（TDA 49-A）
const ra=(c5)=>{const g=newGame(Array(N).fill(1),[2000,2000,2000,2000,150,c5]);g.dealer=5;startHand(g);
 act(g,3,'r',100);act(g,4,'r',150);act(g,5,'r',999);act(g,0,'f');act(g,1,'f');act(g,2,'c');return[g.turn,legal(g,3).canRaise]};
eq(ra(210),[3,true],'100 に上げたあと 150・210 の足りないオールイン：合わせて 110 の上げで満額 80 以上 → 上げ直せる');
eq(ra(170),[3,false],'150・170 なら合わせて 70 で満額に足りない → 上げ直せない');
console.log('ポットの配分：',ng?'NG あり':'OK');

// 3) 決まりどおりに進むか：でたらめに打つ人6人で多数のハンドを回し、チップが増えも減りもしないこと
let hands=0;
const G=newGame(1);
for(let n=0;n<20000;n++){
 startHand(G);hands++;
 let steps=0;
 while(G.phase!='over'){
  if(++steps>400)throw new Error('終わらない');
  if(G.turn==-2){nextStreet(G);continue}
  const p=G.turn,Lg=legal(G,p),r=Math.random();
  ok(!G.fold[p]&&G.chips[p]>0,'動けない人に番が来た');
  const a=r<.15?'f':r<.7?'c':'r';
  act(G,p,a,Lg.min+Math.random()*(Lg.max-Lg.min));
  ok(G.chips.every(x=>x>=0),'チップがマイナス');
 }
 ok(G.board.length==5||!G.res.sd,'ショーダウンなのに場が5枚でない');
 const tot=G.chips.reduce((a,b)=>a+b,0);
 if(tot!=BUY*N+G.rb.reduce((a,b)=>a+b,0)*BUY){ok(false,'チップの合計が合わない '+tot);break}
}
console.log('進行：',hands,'ハンド、チップの合計は毎回一致',ng?'NG あり':'OK');
if(ng){console.log('NG',ng);process.exit(1)}

// 4) 段の強さ：同じ卓で長く回し、段ごとのチップの増減（買い直しを差し引く）を比べる
const M=+process.argv[2]||0;
if(M){
 const table=(lvs,M,trials)=>{
  const g=newGame(1);g.lvs=lvs;g.trials=trials;
  const t0=Date.now();
  for(let n=0;n<M;n++){
   startHand(g);
   while(g.phase!='over'){if(g.turn==-2){nextStreet(g);continue}const d=aiAct(g,g.turn);act(g,g.turn,d.a,d.to)}
  }
  const net=g.chips.map((c,i)=>c-BUY*(1+g.rb[i]));
  return{net,s:(Date.now()-t0)/1000};
 };
 const show=(title,lvs)=>{
  const r=table(lvs,M,150),by={};
  lvs.forEach((l,i)=>{(by[l]=by[l]||[]).push(r.net[i])});
  const NM=['かんたん','ふつう','むずかしい'];
  console.log(title+'（'+M+' ハンド、'+r.s.toFixed(0)+'秒）：'+Object.keys(by).map(l=>{const v=by[l].reduce((a,b)=>a+b,0)/by[l].length;return`${NM[l]} 1人あたり ${v>0?'+':''}${Math.round(v)}（${(v/20/M*100).toFixed(1)} BB/100）`}).join('、'));
 };
 show('2人ずつ',[0,1,2,0,1,2]);
 show('かんたん3・ふつう3',[0,1,0,1,0,1]);
 show('ふつう3・むずかしい3',[1,2,1,2,1,2]);
}
