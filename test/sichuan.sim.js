// 四川麻雀の CPU 同士で長く打ち、段ごとの平均点を出す。使い方：node test/sichuan.sim.js [局数]
// 1局ごとに4席の段を {注目の段1人＋比べる段3人} にし、席は毎局入れ替える。点は1局あたりの平均（ゼロサム）
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(process.env.SRC||path.join(__dirname,'..','sichuan.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{newHand,needs,cpuMove,cnt27}')();
const G=+process.argv[2]||400;
function play(lvs){
 const S=M.newHand([0,0,0,0],Math.floor(Math.random()*4),1);S.lvs=lvs;
 for(let n=0;S.phase!='over';n++){
  if(n>2000)throw new Error('終わらない');
  const w=M.needs(S);if(!w.length)throw new Error('だれも動けない '+S.phase+S.st);
  for(const p of w)if(S.phase!='over')if(M.cpuMove(S,p)===false)throw new Error('不正な手 '+S.phase+S.st+p);
  const tot=S.hands.reduce((a,h,p)=>a+h.length,0)+S.wall.length+S.river.flat().length+S.melds.flat().reduce((a,m)=>a+(m.k=='pon'?3:4),0)+(S.cl&&S.cl.kk?1:0);
  if(tot<108-0||tot>108+3)throw new Error('牌の数が合わない '+tot); // ロンした牌は勝者の手へ（同時ロンは重複）
 }
 if(S.d.reduce((a,b)=>a+b)!==0)throw new Error('点の合計が0でない');
 return S;
}
function vs(a,b){ // 段 a 1人 対 段 b 3人
 let sa=0,sb=0,wa=0,t0=Date.now(),sq=0;
 for(let g=0;g<G;g++){
  const seat=g%4,lvs=[b,b,b,b];lvs[seat]=a;
  const S=play(lvs);
  sa+=S.d[seat];sq+=S.d[seat]**2;sb+=S.d.filter((_,p)=>p!=seat).reduce((x,y)=>x+y,0)/3;if(S.won[seat])wa++;
 }
 const m=sa/G,se=Math.sqrt(sq/G-m*m)/Math.sqrt(G);
 console.log(`${NM[a]}1人 vs ${NM[b]}3人：${NM[a]}の平均 ${m>=0?'+':''}${m.toFixed(2)}点/局（±${(1.96*se).toFixed(2)}）、${NM[b]}の平均 ${(sb/G).toFixed(2)}、${NM[a]}のアガリ率 ${(100*wa/G).toFixed(0)}%　${((Date.now()-t0)/G).toFixed(0)}ms/局`);
 return m;
}
const NM=['初級','中級','上級','達人'];
// 段ごとの成績：同じ段だけの卓でのアガリ率・流局の様子
for(const lv of[0,1,2,3]){let w=0,dr=0,hz=0;const n=Math.min(G,200);for(let g=0;g<n;g++){const S=play([lv,lv,lv,lv]);w+=S.nwon;if(S.nwon<3)dr++;hz+=S.hz.length}
 console.log(`${NM[lv]}だけの卓：1局のアガリ人数 ${(w/n).toFixed(2)}、流局 ${(100*dr/n).toFixed(0)}%、花猪 ${(hz/n).toFixed(2)}人/局`)}
vs(1,0);vs(2,1);vs(3,2);
