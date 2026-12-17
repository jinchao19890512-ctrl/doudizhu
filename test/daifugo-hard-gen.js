// 難しい場面の問題を作る：2人だけ残った終盤を乱数で作り、全部読み（相手の手は出た札から決まる）で正しい手を確かめ、
// 中級（1手の見積もり）が負ける手を選ぶ場面だけを残す。使い方：node test/daifugo-hard-gen.js daifugo.html [作る数] [種]
const fs=require('fs');
const L=fs.readFileSync(process.argv[2]||'daifugo.html','utf8').split('//LOGIC-START')[1].split('//LOGIC-END')[0];
const M=new Function(L+';return{kinds,gen,step,aiPlay,rk,su,isJ,pick}')();
const N=+process.argv[3]||400;let seed=+process.argv[4]||1;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}; // mulberry32（前の LCG は同じ場面が4つおきに出た）
Math.random=rnd; // look() の乱数もそろえる
const SM='♠♥♦♣',RN=['3','4','5','6','7','8','9','10','J','Q','K','A','2'];
const nm=x=>x>=52?'JK':SM[M.su(x)]+RN[M.rk(x)],key=cs=>!cs?'pass':cs.slice().sort((a,b)=>a-b).map(nm).join(' ');
const mkS=(h0,h1,last,rev)=>{const all=[...Array(54).keys()],used=new Set([...h0,...h1,...(last?last.cs:[])]);
 return{hands:[h0.slice().sort((a,b)=>a-b),h1.slice().sort((a,b)=>a-b),[],[]],bl:0,f0:0,title:null,rich:-1,out:all.filter(x=>!used.has(x)).concat(last?last.cs:[]),rev,last,fld:last?{p:last.p,cs:last.cs.slice()}:null,pd:[],sg:null,bad:[],pz:[],fin:[2,3],ochi:-1,phase:'play',turn:0,lvs:null,lv:1}};
const cl=S=>JSON.parse(JSON.stringify(S));
const done=S=>{if(S.bad.includes(0))return 0;if(S.bad.includes(1))return 1;const i=S.fin.indexOf(0),j=S.fin.indexOf(1);return i<0&&j<0?null:j<0||i>=0&&i<j?1:0}; // 終わると残った人も fin に入るので、順で決める
const memo=new Map();
function win(S){ // 席0が先に（反則でなく）上がれるか。両者とも最善
 const k=JSON.stringify([S.hands[0],S.hands[1],S.last&&[S.last.cs,S.last.p,S.last.k.b],S.rev,S.turn,S.pd]);if(memo.has(k))return memo.get(k);
 const t=S.turn,ms=M.gen(S.hands[t],S.last?S.last.k:null,S.rev).concat(S.last?[null]:[]);let r=t==0?0:1;
 for(const m of ms){const T=cl(S);M.step(T,t,m);let v=done(T);if(v==null)v=win(T);if(t==0&&v){r=1;break}if(t==1&&!v){r=0;break}}
 memo.set(k,r);return r;
}
const moves=S=>{const h=S.hands[0],tg=S.last?S.last.k:null,o=[],seen=new Set();
 const add=c=>{const k=key(c);if(!seen.has(k)&&(!c||M.pick(c,tg,S.rev))){seen.add(k);o.push(c)}};
 for(const m of M.gen(h,tg,S.rev)){const js=m.filter(M.isJ),ns=m.filter(x=>!M.isJ(x));
  if(ns.length&&ns.every(x=>M.rk(x)==M.rk(ns[0]))){const same=h.filter(x=>!M.isJ(x)&&M.rk(x)==M.rk(ns[0])),n=ns.length; // 同じ数字の札の言い替え（gen は1つにまとめる）
   const rec=(i,a)=>{if(a.length==n)return add(a.concat(js));for(let k=i;k<same.length;k++)rec(k+1,a.concat([same[k]]))};rec(0,[])}else add(m)}
 if(S.last)add(null);return o};
const val=(S,m)=>{const T=cl(S);M.step(T,0,m);const v=done(T);return v==null?win(T):v};
const out=[],seenPos=new Set();let tried=0;
if(process.argv[5]=='pz'){ // パスの記録を読む問：相手の手は「残りの札」の一部。相手が前に1枚の札 z にパスした＝z に勝つ1枚を持たない。それに合う全部の手で勝てる手が正解
 const comb=(a,k)=>k==0?[[]]:a.length<k?[]:comb(a.slice(1),k-1).map(c=>[a[0],...c]).concat(comb(a.slice(1),k));
 while(out.length<N&&tried<N*3000){tried++;memo.clear();
  const d=[...Array(54).keys()];for(let i=d.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
  const a=3+Math.floor(rnd()*2),b=2+Math.floor(rnd()*2),e=2+Math.floor(rnd()*2),h0=d.slice(0,a),pool=d.slice(a,a+b+e),z=d[a+b+e],rev=0;
  const zk=M.kinds([z])[0],hs=comb(pool,b),cons=hs.filter(h=>!M.gen(h,zk,rev).length);if(!cons.length||cons.length==hs.length)continue;
  const S0=mkS(h0,cons[0],null,rev),ms=moves(S0);if(ms.length<2)continue;
  const rate=(m,H)=>{let w=0;for(const h of H){memo.clear();const S=mkS(h0,h,null,rev);w+=val(S,m)}return w/H.length};
  const rc=ms.map(m=>rate(m,cons)),ra=ms.map(m=>rate(m,hs));
  const W=ms.filter((_,i)=>rc[i]==1);if(!W.length)continue;const bw=Math.max(...ms.map((m,i)=>rc[i]==1?ra[i]:-1));
  const trap=ms.filter((_,i)=>rc[i]<1&&ra[i]>bw);if(!trap.length)continue; // 記録を読まないと、こちらの方が勝ちやすく見える
  const sk=key(h0)+'|'+key(pool)+'|'+nm(z);if(seenPos.has(sk))continue;seenPos.add(sk);
  out.push({h0:h0.map(nm),pool:pool.map(nm),b,z:nm(z),ok:W.map(key),ng:ms.filter((_,i)=>rc[i]<1).map(key),trap:trap.map(key),cons:cons.map(h=>key(h))});
 }
 console.log(JSON.stringify(out));process.exit(0);
}
while(out.length<N&&tried<N*400){tried++;
 const d=[...Array(54).keys()];for(let i=d.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[d[i],d[j]]=[d[j],d[i]]}
 const a=3+Math.floor(rnd()*3),b=2+Math.floor(rnd()*3),h0=d.slice(0,a),h1=d.slice(a,a+b),rev=rnd()<.15?1:0;
 let last=null;if(rnd()<.4){const o=M.gen(h1,null,rev).filter(c=>c.length<=2);if(!o.length)continue;const cs=o[Math.floor(rnd()*o.length)];last={p:1,k:M.kinds(cs)[0],cs};h1.splice(0,h1.length,...h1.filter(x=>!cs.includes(x)));if(!h1.length)continue}
 const S=mkS(h0,h1,last,rev),ms=moves(S);if(ms.length<2)continue;const sk=key(S.hands[0])+'|'+key(S.hands[1])+'|'+(last?key(last.cs):'')+rev;if(seenPos.has(sk))continue;seenPos.add(sk);
 const vs=ms.map(m=>val(S,m)),W=ms.filter((_,i)=>vs[i]),B=ms.filter((_,i)=>!vs[i]);if(!W.length||!B.length)continue;
 const m1=M.aiPlay({...cl(S),lv:1},0);if(W.some(w=>key(w)==key(m1)))continue; // 中級が正しく打てる場面は易しい
 const pv=(S,m)=>{const T=cl(S),seq=[key(m)];M.step(T,0,m);for(let n=0;n<12&&done(T)==null;n++){const t=T.turn,ms=M.gen(T.hands[t],T.last?T.last.k:null,T.rev).concat(T.last?[null]:[]);let b=ms[0];for(const x of ms){const U=cl(T);M.step(U,t,x);let v=done(U);if(v==null)v=win(U);if(t==0?v:!v){b=x;break}}seq.push((t?'相手 ':'')+key(b));M.step(T,t,b)}return seq.join(' → ')};
 const w0=W[0],m1b=B.find(x=>key(x)==key(m1))||B[0];
 out.push({h0:h0.map(nm),h1:S.hands[1].map(nm),last:last&&{cs:last.cs.map(nm),p:1},rev,ok:W.map(key),ng:B.map(key),mid:key(m1),pvok:pv(S,w0),pvng:pv(S,m1b)});
}
console.log(JSON.stringify(out));
