// node test/hanafuda-duel.js <a の段> <b の段> <配り数> [開始の種]：段 0〜3（初級〜達人）。同じ配りを席を入れ替えて2回打ち、a 側の1か月あたりの点差を出す
const fs=require('fs');
const L=fs.readFileSync(require('path').join(__dirname,'..','hanafuda.html'),'utf8').split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{newRound,playHand,draw,finishDraw,koi,aiMove,aiPick,aiKoi}')();
const [a,b,n]=process.argv.slice(2,5).map(Number),s0=+process.argv[5]||1;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
function round(lvs,oya,seed){
 const R={oya},mr=Math.random;Math.random=rng(seed);M.newRound(R);Math.random=mr;
 while(R.phase!='over'){const p=R.turn,lv=lvs[p];
  if(R.phase=='play'){const m=M.aiMove(R,p,lv);M.playHand(R,p,m.c,m.t)}
  else if(R.phase=='draw')M.draw(R,p);
  else if(R.phase=='pick')M.finishDraw(R,p,M.aiPick(R,p,lv));
  else M.koi(R,p,M.aiKoi(R,p,lv));}
 const r=R.res;return r.w<0?0:r.w==0?r.tot:-r.tot; // 席0から見た点
}
let d=0,d2=0;
for(let i=0;i<n;i++){const sd=s0+i,oya=i%2,x=(round([a,b],oya,sd)-round([b,a],oya,sd))/2;d+=x;d2+=x*x}
console.log(JSON.stringify({a,b,n,sum:d,sq:d2}));
// 並べて回した結果の JSON を足し合わせるときは sum・sq・n を合計し、平均＝sum/n、95%の幅＝平均±1.96×√((sq/n−平均²)/n)
{const m=d/n,se=Math.sqrt((d2/n-m*m)/n);console.log(`${a}対${b}：${n}組（${2*n}か月） 1か月あたり ${m.toFixed(2)}、95%の幅 ${(m-1.96*se).toFixed(2)}〜${(m+1.96*se).toFixed(2)}`)}
