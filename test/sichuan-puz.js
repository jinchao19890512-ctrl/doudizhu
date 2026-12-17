// 四川麻雀の場面の問題（test/sichuan-puz.json）を段 0〜3 の CPU に解かせて数える。使い方：node test/sichuan-puz.js [-v]
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','sichuan.html'),'utf8');
const L=src.split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{newHand,aiAs,cnt27,isHu,su}')();
const PZ=JSON.parse(fs.readFileSync(path.join(__dirname,'sichuan-puz.json'),'utf8'));
const N=20; // 初級・中級は乱数で手が変わるので、各段 N 回解かせて ok の割合を数える
let seed=1;Math.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
const SU='mps',tn=t=>(t%9+1)+SU[t/9|0];
// '123m 45p' → 牌の id（同じ種類は 0,1,2… 番目の写し）
function ids(s,used){const r=[];for(const g of (s||'').split(' ').filter(Boolean)){const o=SU.indexOf(g.slice(-1))*9;for(const d of g.slice(0,-1)){const t=o+ +d-1;used[t]=used[t]||0;if(used[t]>3)throw Error('5枚目 '+tn(t));r.push(t*4+used[t]++)}}return r}
function build(P){
 const st=P.state,p=P.seat,S=M.newHand([0,0,0,0],0,1),u={};
 S.hands=[[],[],[],[]];S.hands[p]=ids(st.hand,u).sort((a,b)=>a-b);
 S.river=[[],[],[],[]];for(const q in st.river||{})S.river[q]=ids(st.river[q],u);
 S.wall=Array(40).fill(0);S.melds=[[],[],[],[]];S.won=[null,null,null,null];
 S.lvs=[1,1,1,1];S.phase=st.phase=='claim'?'play':st.phase;
 if(st.phase=='swap'){S.swp=[0,0,0,0];return S}
 S.swp=[1,1,1,1];
 if(st.phase=='que'){S.que=[0,1,2,0].map((x,i)=>i==p?-1:x);S.got=[[],[],[],[]];for(const t of ids(st.got,{}).map(x=>x>>2)){const k=S.hands[p].find(x=>x>>2==t&&!S.got[p].includes(x));if(k==null)throw Error(P.id+' got が手に無い');S.got[p].push(k)}return S} // got：換三張で受け取った牌
 const q=SU.indexOf(st.que);S.que=[0,1,2,0].map((x,i)=>i==p?q:(q+1+i)%3);
 if(st.phase=='play'){S.turn=p;S.st='act';S.drawn=S.hands[p][S.hands[p].length-1];return S}
 // 鳴き・ロン：捨てられた牌に対して自分が言えること
 const id=ids(st.dis,u)[0],t=id>>2,c=M.cnt27(S.hands[p]),op=[];
 c[t]++;if(M.isHu(c,0,q))op.push('hu');c[t]--;
 if(c[t]>=2)op.push('pon');if(c[t]==3)op.push('kan');
 if(!op.length)throw Error(P.id+' 言えることがない');
 S.turn=-1;S.st='claim';S.river[st.from].push(id);S.cl={id,from:st.from,op:{[p]:op},an:{}};
 return S;
}
const ans=a=>a.k=='swap'?a.ids.map(x=>x>>2).sort((x,y)=>x-y).map(tn).join(' '):a.k=='que'?SU[a.s]:a.k=='claim'?a.a:a.k=='dis'?tn(a.t):a.k=='hu'?'hu':a.k+' '+tn(a.t);
// 問題の作りの点検：捨て牌の答えは手にあること、ロン・鳴きの ok は言えること
for(const P of PZ){
 const S=build(P),st=P.state;
 if(st.phase=='play')for(const x of P.ok.concat(P.ng))if(x!='hu'&&!S.hands[P.seat].some(i=>tn(i>>2)==x))throw Error(P.id+' 手に無い '+x);
 if(st.phase=='play'&&P.ok.includes('hu')&&!M.isHu(M.cnt27(S.hands[P.seat]),0,S.que[P.seat]))throw Error(P.id+' 和了の形でない');
 if(st.phase=='claim')for(const x of P.ok)if(x!='pass'&&!S.cl.op[P.seat].includes(x))throw Error(P.id+' 言えない '+x);
}
const V=process.argv.includes('-v'),LV=['初級','中級','上級','達人'],tot={};
const miss=[];
for(const P of PZ){
 const row=[];
 for(let lv=0;lv<4;lv++){
  const tally={};let okn=0;
  for(let i=0;i<N;i++){const a=ans(M.aiAs(build(P),P.seat,lv));tally[a]=(tally[a]||0)+1;if(P.ok.includes(a))okn++}
  const top=Object.entries(tally).sort((a,b)=>b[1]-a[1])[0][0],k=P.ok.includes(top)?'ok':P.ng.includes(top)?'ng':'他';
  const T=tot[lv]=tot[lv]||{典型:0,難:0};T[P.lvl]+=okn/N;
  row.push(`${k}(${top}${okn<N&&okn?` ok${okn}/${N}`:''})`);
  if(k!='ok')miss.push(`${P.id} ${LV[lv]}：${top}（${k}）`);
 }
 if(V||row.some(r=>!r.startsWith('ok')))console.log(P.id.padEnd(8),row.join('  '));
}
const NT=PZ.filter(x=>x.lvl=='典型').length,NH=PZ.length-NT;console.log(`
段ごとの正解数（N 回の平均。典型${NT}・難${NH}）`);
for(let lv=0;lv<4;lv++){const T=tot[lv];console.log(`${LV[lv]}  典型 ${T.典型.toFixed(1)}/${NT}  難 ${T.難.toFixed(1)}/${NH}  計 ${(T.典型+T.難).toFixed(1)}/${NT+NH}`)}
