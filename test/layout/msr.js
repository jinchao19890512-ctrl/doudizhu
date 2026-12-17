// 部品の箱（画面に対する％）と重なりを測る。window.__msr(scene) → {parts:[[名,手本,実測]],ov:[...]}
window.__msr=function(scene){const UP=scene=='番'?[...document.querySelectorAll('#hand .cd')].filter((e,k)=>k%3==0):[];UP.forEach(e=>{e.style.transition='none';e.classList.add('up')});
 const V=(innerWidth>innerHeight);
 const box=sel=>{const es=[...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden');if(!es.length)return null;let l=1e9,r=-1e9,t=1e9,b=-1e9;for(const e of es){const q=e.getBoundingClientRect();if(!q.width||!q.height)continue;l=Math.min(l,q.left);r=Math.max(r,q.right);t=Math.min(t,q.top);b=Math.max(b,q.bottom)}if(r<0)return null;return[l/innerWidth*100,r/innerWidth*100,t/innerHeight*100,b/innerHeight*100].map(v=>Math.round(v))};
 const P={
  番:[['手札','#hand .cd',[14,98,60,92]],['ボタン列','#bs button',[25,76,50,60]],['左の席','#o2 .hat, #o2 .av, #o2 .who',[10,22,15,55]],['右の席','#o1 .hat, #o1 .av, #o1 .who',[78,92,15,55]],['左の札数','#o2 .cnt',[27,30,40,46]],['右の札数','#o1 .cnt',[70,73,40,46]],['自分の顔','#mine',[0,14,55,92]],['底札','#bot',[44,54,0,9]],['下の帯','#info',[0,100,93,100]]],
  出した直後:[['自分の出した札','#mz .cd',[25,75,45,62]],['左の出した札','#z2 .cd',[27,46,23,40]],['右の出した札','#z1 .cd',[54,73,23,40]],['パスの字','#table .bub.ps',[65,74,28,37]],['手札','#hand .cd',[14,98,60,92]]],
  結果1段目:[['相手の残り札','#z1 .cd, #z2 .cd',[27,79,23,37]],['左の±','.ent-say.win, .ent-say.lose',null],['真ん中の大字','.hub-win b',[35,65,48,60]]],
  結果2段目:[['題の大字','.hub-res .bd',[48,66,10,28]],['明るい板','.hub-res .in',[40,100,25,78]],['±','.hub-res .sb',[82,100,15,22]]]
 }[scene]||[];
 const parts=P.map(([n,s,ref])=>[n,ref,box(s)]);
 if(scene=='結果1段目'){parts.splice(1,1);const L=[...document.querySelectorAll('.ent-say')].filter(e=>e.getClientRects().length).map(e=>{const q=e.querySelector('b,.d')||e;const r=q.getBoundingClientRect();return[r.left/innerWidth*100,r.right/innerWidth*100,r.top/innerHeight*100,r.bottom/innerHeight*100].map(Math.round)}).sort((a,b)=>a[2]-b[2]||a[0]-b[0]);
  const ref=[[14,36,40,48],[68,85,40,48],[14,36,83,90]];const nm=['左の±','右の±','自分の±'];
  const Lf=L.filter(x=>x[0]<50);const pick=[Lf[0],L.find(x=>x[0]>=50),Lf[1]];pick.forEach((x,i)=>parts.splice(1+i,0,[nm[i],ref[i],x||null]))}
 // 重なり：ボタン・帯・大字・パスの字 と 札
 const rs=s=>[...document.querySelectorAll(s)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden'&&getComputedStyle(e).opacity!='0').map(e=>[s,e.getBoundingClientRect(),e]);
 const A=[...rs('#bs button'),...rs('.ent-say'),...rs('.hub-win b'),...rs('#table .bub'),...rs('.hub-res .bd'),...rs('.hub-res .lk'),...rs('.hub-nt .cnt')],B=[...rs('#hand .cd'),...rs('#mz .cd'),...rs('#z1 .cd'),...rs('#z2 .cd'),...rs('#bot .cd'),...rs('.hub-nt .av'),...rs('.hub-nt .who'),...rs('.hub-res tr')];
 const ov=[];const RS=scene=='結果2段目';for(const[a,x,ea]of A)for(const[b,y,eb]of B){if(ea.contains(eb)||eb.contains(ea))continue;if(RS&&!eb.closest('.hub-res'))continue;const w=Math.min(x.right,y.right)-Math.max(x.left,y.left),h=Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top);if(w>1&&h>1)ov.push(a+' × '+b+' '+Math.round(w)+'×'+Math.round(h)+'px')}
 const sk=(x,y)=>x==y||x.contains(y)||y.contains(x);const ov2=[];for(const[a,x]of A)for(const[b,y]of B){}
 const io=document.querySelector('.hub-res .in'),lk=document.querySelector('.hub-res .lk');if(io&&lk&&lk.getBoundingClientRect().bottom>io.getBoundingClientRect().bottom-2)ov.push('場を見る が板の下端より下 '+Math.round(lk.getBoundingClientRect().bottom-io.getBoundingClientRect().bottom)+'px');
 const bd=document.querySelector('.hub-res .bd');if(V&&bd&&io&&bd.getBoundingClientRect().bottom>io.getBoundingClientRect().top+1)ov.push('題の大字が板にかぶる '+Math.round(bd.getBoundingClientRect().bottom-io.getBoundingClientRect().top)+'px');
 for(const c of document.querySelectorAll('#hand .cd,#mz .cd,#z1 .cd,#z2 .cd,.hub-left .cd')){const n=c.nextElementSibling;if(!n||!n.classList.contains('cd')||!c.getClientRects().length)continue;const r=c.getBoundingClientRect(),q=n.getBoundingClientRect();if(q.left-r.left<r.width*.27-.5)ov.push('数字が欠ける '+(c.parentNode.id||c.parentNode.parentNode.id)+' 見える'+Math.round(q.left-r.left)+'px<数字'+Math.round(r.width*.27)+'px')}
 UP.forEach(e=>{e.classList.remove('up');e.style.transition=''});return {parts,ov:[...new Set(ov)]}};
