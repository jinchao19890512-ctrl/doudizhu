// CPU の段の強さを、長く回した平均順位で比べる。 node test/riichi-sim.js [対局数] [1=東風/2=半荘] [4|3 人]
// 毎回 かんたん・ふつう・むずかしい＋もう1人（3段を順番に）を、席をまぜて座らせる
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','riichi.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const R=new Function(L+';return{newGame,cpuStep,resolve,nextKyoku,rank}')();
const N=+process.argv[2]||300,LEN=+process.argv[3]||1,NP=+process.argv[4]||4;
const name=['初級','中級','上級'];
const st=[0,1,2].map(()=>({n:0,rank:0,pt:0,win:0,deal:0,hands:0}));
const t0=Date.now();
for(let g=0;g<N;g++){
 const lv=NP==3?[0,1,2]:[0,1,2,g%3];for(let i=NP-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[lv[i],lv[j]]=[lv[j],lv[i]]}
 const S=R.newGame(LEN,Math.random,NP);S.lvs=lv;
 while(S.phase!='end'){
  if(S.phase=='turn')R.cpuStep(S);
  else if(S.phase=='call')R.resolve(S);
  else{
   const r=S.res;for(let p=0;p<NP;p++)st[lv[p]].hands++;
   if(r.t=='agari'){st[lv[r.w]].win++;if(r.from>=0)st[lv[r.from]].deal++}
   R.nextKyoku(S);
  }
 }
 S.fin.rank.forEach((p,i)=>{const s=st[lv[p]];s.n++;s.rank+=i+1;s.pt+=S.fin.score[p]});
}
console.log(`${N}対局（${NP}人・${LEN==1?'東風戦':'半荘戦'}）${((Date.now()-t0)/1000).toFixed(0)}秒`);
for(let i=0;i<3;i++){const s=st[i];console.log(`${name[i]}\t平均順位 ${(s.rank/s.n).toFixed(2)}\t平均点 ${Math.round(s.pt/s.n)}\tアガリ率 ${(100*s.win/s.hands).toFixed(1)}%\t放銃率 ${(100*s.deal/s.hands).toFixed(1)}%`)}
