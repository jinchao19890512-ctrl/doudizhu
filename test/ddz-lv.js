// 闘地主の段の差：node test/ddz-lv.js ddz.html A B N [bid] > r/x-1.txt（何本か並べる）
// 集計：node test/ddz-lv.js sum r/x-*.txt（平均と95%の幅）
// 同じ配りで「A地主×B農民」と「B地主×A農民」を打ち、A側の勝ちの割合（0〜1）を1配りの値にする。
// bid（または bidonly）を付けると入札から打ち、A側の1配りあたりの点（地主±2×倍、農民∓1×倍）を値にする。1配りごとに合計と2乗和を出す（最後の行を集計に使う）
const fs=require('fs');
if(process.argv[2]=='sum'){let s=0,q=0,n=0,a=0,b=0,hw=0;for(const f of process.argv.slice(3)){const t=fs.readFileSync(f,'utf8').trim().split(/\r?\n/).filter(l=>l.startsWith('{')).pop();if(!t)continue;const j=JSON.parse(t);s+=j.sum;q+=j.sq;n+=j.n;if(j.ws!=null){a+=j.ws;b+=j.wq;hw=1}}
 const m=s/n,h=1.96*Math.sqrt(q/n-m*m)/Math.sqrt(n);console.log('n',n,hw?'点':'平均',m.toFixed(3),'95%',(m-h).toFixed(3),(m+h).toFixed(3));if(hw){const w=a/n,k=1.96*Math.sqrt(b/n-w*w)/Math.sqrt(n);console.log('勝ちの割合',w.toFixed(3),'95%',(w-k).toFixed(3),(w+k).toFixed(3))}process.exit()}
const src=fs.readFileSync(process.argv[2],'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{cls,aiPlay,aiBid,ALL}')();
const [A,B,N]=process.argv.slice(3,6).map(Number),bid=/^bid/.test(process.argv[6]||''),only=process.argv[6]=='bidonly'; // bidonly：入札だけ A/B、打つのは全員上級（7番目の引数で段を変えられる）
const play=(S,lvs)=>{let turn=S.land,passes=0;S.out=[];S.last=null;
 for(let st=0;;st++){if(st>600)throw'loop';const cs=M.aiPlay(S,turn,lvs[turn]);
  if(!cs){if(++passes==2){S.last=null;passes=0}}else{const k=M.cls(cs,S.last&&S.last.k);S.hands[turn]=S.hands[turn].filter(x=>!cs.includes(x));S.out.push(...cs);if(k.t=='bomb'||k.t=='rocket')S.mult*=2;S.last={p:turn,k,cs};passes=0;if(!S.hands[turn].length)return turn==S.land}
  turn=(turn+1)%3}};
const mk=(d,land)=>{const S={hands:[d.slice(0,17),d.slice(17,34),d.slice(34,51)],bottom:d.slice(51),land,mult:1};if(land>=0)S.hands[land]=S.hands[land].concat(d.slice(51));return S};
// 入札：first から順に「地主になる」、名乗った後の人が一度ずつ「奪う」、奪われたら名乗った人が一度奪い返す。決まったら3人が「倍」
const auction=(d,first,lvs)=>{const S=mk(d,-1);S.nb=[0,0,0];let cand=-1,caller=-1;
 S.phase='call';for(let i=0;i<3&&cand<0;i++){const p=(first+i)%3;if(M.aiBid(S,p,lvs[p]))cand=caller=p;else S.nb[p]=1}
 if(cand<0)return null;
 S.phase='rob';let rob=0;for(let i=1;i<3;i++){const p=(caller+i)%3;if(S.nb[p])continue;if(M.aiBid(S,p,lvs[p])){cand=p;rob++;S.mult*=2}else S.nb[p]=1}
 if(rob&&cand!=caller&&M.aiBid(S,caller,lvs[caller])){cand=caller;S.mult*=2}
 S.land=cand;S.hands[cand]=S.hands[cand].concat(S.bottom);S.phase='dbl';
 for(let i=0;i<3;i++){const p=(cand+i)%3;if(M.aiBid(S,p,lvs[p]))S.mult*=2}
 return S};
let sum=0,sq=0,n=0,ws=0,wq=0; // ws・wq：pt のときの勝ちの割合（点と並べて出す）
const add=x=>{sum+=x;sq+=x*x;n++};
// pt：node test/ddz-lv.js ファイル A B N pt 種。運を打ち消す測り方。配りごとに乱数の種を決め、席を入れ替えた2局で同じ乱数の並びを使い、A側の点（地主±2×倍、農民2人で∓2×倍）の平均を1配りの値にする。種は既定1
const pt=process.argv[6]=='pt',seed0=+(process.argv[7]||1);let rs=0;const rnd=()=>{rs|=0;rs=rs+0x6D2B79F5|0;let z=Math.imul(rs^rs>>>15,1|rs);z=z+Math.imul(z^z>>>7,61|z)^z;return((z^z>>>14)>>>0)/4294967296};
if(pt&&!Number.isFinite(seed0))throw'種は数で';if(pt)Math.random=rnd;
for(let i=0;i<N;i++){rs=seed0*1e6+i;const d=M.ALL.slice().sort(()=>Math.random()-.5);
 if(!bid){const land=i%3,lv=l=>[0,1,2].map(p=>p==land?l:(l==A?B:A));
  if(pt){const s=rs,S1=mk(d,land),w1=play(S1,lv(A));rs=s;const S2=mk(d,land),w2=play(S2,lv(B));add(((w1?2:-2)*S1.mult+(w2?-2:2)*S2.mult)/2);const x=((w1?1:0)+(w2?0:1))/2;ws+=x;wq+=x*x;console.log(JSON.stringify({sum,sq,n,ws,wq}));continue}
  const w1=play(mk(d,land),lv(A)),w2=play(mk(d,land),lv(B));add(((w1?1:0)+(w2?0:1))/2);console.log(JSON.stringify({sum,sq,n}));continue}
 // 入札あり：A1人＋B2人の3通りと B1人＋A2人の3通り。A側の1席あたりの点 − B側の1席あたりの点
 let a=0,na=0,b=0,nb=0;
 for(const one of[A,B])for(let s=0;s<3;s++){const lvs=[0,1,2].map(p=>p==s?one:(one==A?B:A));const S=auction(d,i%3,lvs);if(!S)continue;
  const P=+(process.argv[7]??2),lw=play(S,only?[P,P,P]:lvs);S.hands.forEach((_,p)=>{const v=(p==S.land?2:-1)*(lw?1:-1)*S.mult;if(lvs[p]==A){a+=v;na++}else{b+=v;nb++}})}
 if(na&&nb){add(a/na-b/nb);console.log(JSON.stringify({sum,sq,n}))}}
