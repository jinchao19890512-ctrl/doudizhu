// CPU の段の強さを、長く回して比べる。
//  node test/riichi-sim.js [対局数] [1=東風/2=半荘] [4|3 人]          … 初級・中級・上級・達人をまぜて座らせる（4人は全段、3人は3段を順番に）
//  node test/riichi-sim.js [対局数] [1|2] [4|3] [段A] [段B]            … 2段だけ（4人：A2人 対 B2人、3人：A2・B1 と A1・B2 を交互）、席はまぜる
// 2段の比べでは、同じ配牌で段を入れ替えた2対局を1組にして（対局数は組の数）、1組ごとの「A の平均順位 − B の平均順位」「A の平均点 − B の平均点」の平均と 95% の幅（±1.96×標準偏差/√n）を出す。
// 並列：環境変数 J（既定 8）個のスレッドに分ける
// 環境変数 RIICHI にファイルを渡すと、riichi.html の代わりにそれを読む（作りかけの案を比べるとき）
const fs=require('fs'),path=require('path'),{Worker,isMainThread,parentPort,workerData}=require('worker_threads');
const name=['初級','中級','上級','達人'];
function load(){
 const src=fs.readFileSync(process.env.RIICHI||path.join(__dirname,'..','riichi.html'),'utf8');
 const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
 return new Function(L+';return{newGame,cpuStep,resolve,nextKyoku,rank}')();
}
function mul(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function run({N,LEN,NP,A,B,off}){
 const R=load(),st=name.map(()=>({n:0,rank:0,pt:0,win:0,deal:0,hands:0})),dr=[],dp=[];
 for(let g=0;g<N;g++){
  const gg=g+off;let lv;
  if(A==null)lv=NP==3?[gg%4,(gg+1)%4,(gg+2)%4]:[0,1,2,3];
  else lv=NP==3?(gg%2?[A,A,B]:[A,B,B]):[A,A,B,B];
  for(let i=NP-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[lv[i],lv[j]]=[lv[j],lv[i]]}
  // 2段の比べは、同じ配牌（同じ乱数）で段を入れ替えてもう1回打ち、2回の差の平均を1件にする（配牌の運を打ち消す）
  const seed=Math.floor(Math.random()*2**32),ks=A==null?[0]:[0,1];let sr=0,sp=0;
  for(const k of ks){
   const lw=k?lv.map(v=>v==A?B:A):lv,rnd=mul(seed);
   const S=R.newGame(LEN,rnd,NP);S.lvs=lw;
   while(S.phase!='end'){
    if(S.phase=='turn')R.cpuStep(S);
    else if(S.phase=='call')R.resolve(S);
    else{
     const r=S.res;for(let p=0;p<NP;p++)st[lw[p]].hands++;
     if(r.t=='agari'){st[lw[r.w]].win++;if(r.from>=0)st[lw[r.from]].deal++}
     R.nextKyoku(S,rnd);
    }
   }
   const rk=[];S.fin.rank.forEach((p,i)=>{rk[p]=i+1;const s=st[lw[p]];s.n++;s.rank+=i+1;s.pt+=S.fin.score[p]});
   if(A!=null){
    const m=(t,f)=>{const a=lw.map((v,p)=>v==t?f(p):null).filter(x=>x!=null);return a.reduce((x,y)=>x+y,0)/a.length};
    sr+=(m(A,p=>rk[p])-m(B,p=>rk[p]))/2;sp+=(m(A,p=>S.fin.score[p])-m(B,p=>S.fin.score[p]))/2;
   }
  }
  if(A!=null){dr.push(sr);dp.push(sp)}
 }
 return{st,dr,dp};
}
if(!isMainThread)parentPort.postMessage(run(workerData));
else{
 const N=+process.argv[2]||300,LEN=+process.argv[3]||1,NP=+process.argv[4]||4;
 const two=process.argv[6]!=null,A=two?+process.argv[5]:null,B=two?+process.argv[6]:null; // 段は2つそろったときだけ
 const J=Math.min(+process.env.J||8,N),t0=Date.now();
 const parts=[...Array(J).keys()].map(i=>{const n=Math.floor(N/J)+(i<N%J?1:0),off=Math.floor(N/J)*i+Math.min(i,N%J);
  return new Promise((ok,ng)=>{const w=new Worker(__filename,{workerData:{N:n,LEN,NP,A,B,off}});w.on('message',ok);w.on('error',ng)})});
 Promise.all(parts).then(rs=>{
  const st=name.map((_,i)=>{const s={n:0,rank:0,pt:0,win:0,deal:0,hands:0};for(const r of rs)for(const k in s)s[k]+=r.st[i][k];return s});
  console.log(`${N}対局（${NP}人・${LEN==1?'東風戦':'半荘戦'}${A!=null?`・${name[A]} 対 ${name[B]}`:''}）${((Date.now()-t0)/1000).toFixed(0)}秒`);
  for(let i=0;i<4;i++){const s=st[i];if(s.n)console.log(`${name[i]}\t平均順位 ${(s.rank/s.n).toFixed(2)}\t平均点 ${Math.round(s.pt/s.n)}\tアガリ率 ${(100*s.win/s.hands).toFixed(1)}%\t放銃率 ${(100*s.deal/s.hands).toFixed(1)}%`)}
  if(A!=null){
   const ci=a=>{const n=a.length,m=a.reduce((x,y)=>x+y,0)/n,sd=n>1?Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(n-1)):0;return[m,1.96*sd/Math.sqrt(n)]};
   const[r,rw]=ci(rs.flatMap(x=>x.dr)),[p,pw]=ci(rs.flatMap(x=>x.dp));
   console.log(`順位の差（${name[A]}−${name[B]}、負なら${name[A]}が上）${r.toFixed(3)} ±${rw.toFixed(3)}  → 95%の幅 [${(r-rw).toFixed(3)}, ${(r+rw).toFixed(3)}]`);
   console.log(`点の差（${name[A]}−${name[B]}）${Math.round(p)} ±${Math.round(pw)}  → 95%の幅 [${Math.round(p-pw)}, ${Math.round(p+pw)}]`);
  }
 }).catch(e=>{console.error(e);process.exit(1)});
}
