// 人の成績（ランキング用、全ゲーム共通）。勝ちの決め方は _台帳\資料\ranking.md
// 置き場：rk/<game>/<s1〜s4|o>/<名前のキー> = {nm:名前, n:戦数, w:勝ち数, p:点・チップの増減の合計}  s1〜s4＝一人（CPU 初級〜達人）、o＝オンライン（ほかに人がいた局）。s（段なし）は 12-16 までの古い記録で、画面に出さない
//        ru/<名前のキー> = その名前を最初に記録した端末の uid（ほかの端末からは同じ名前の成績に書けない）
// 使い方：
//  RANK.live(game,nm,on,S,b)          … 局の途中（結果の前）の描き直しで呼ぶ。S＝その局の状態（S.rk を付ける）、b＝今その局に賭けている額（チップのゲームだけ。抜けたらこれを負け）
//  RANK.done(game,nm,{on,win,p,id},S) … 人が1局（1回）終えたときに呼ぶ。on＝ほかの席に人がいたか、win＝勝ったか、p＝点の増減、
//                                      id＝その局だけの値（同じ id は2回数えない。オンラインで同じ結果が何度届いても1回）
//  RANK.list(game,m,cb)  … cb([{nm,n,w,p}]) を変わるたびに呼ぶ（つながらなければ cb(null)）。止めるときは戻り値の関数を呼ぶ
//  RANK.show(game,m,lv) … ランキングの画面（白い dialog）を開く。game を省くと闘地主、m は 's'（一人）か 'o'（オンライン）、lv は一人の段 1〜4（既定 4＝達人）
//  RANK.taken(nm)        … その名前がほかの端末の持ち物で、ここでは数えられないなら true
// 名前が空・「あなた」・「ゲスト」のときは数えない（だれの成績か分からないため）
(()=>{
const HS='rank-h',Q='rank-q',IDS='rank-ids',TK='rank-taken',OP='rank-open',LK='rank-lock',ME=Math.random().toString(36).slice(2);
const key=nm=>encodeURIComponent(nm).replace(/[.%]/g,c=>c=='.'?'_2E':'_'); // mimic.js と同じ
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// 対局の通信はタブごとに別人（SESSION）なので、成績には端末に残る別の匿名ログインを使う
let dbp=null;
// 手元（localhost・127.0.0.1・file:）で開いたページは本番に送らない（試しの自動対局が本番に入ったため。偽 DB の試しは RANK_TEST=1）
const LOCAL=typeof location=='object'&&(/^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname)||location.protocol=='file:');
function db(){
 return dbp||(dbp=Promise.resolve().then(()=>{if(LOCAL&&!window.RANK_TEST&&!window.FAKEFB)throw Error('手元のページからは本番に送らない');const f=window.NET?NET.fb:window.fb;if(typeof f!='function')throw Error('fb がまだ無い');return f()}).then(async()=>{
  const app=firebase.apps.find(a=>a.name=='rank')||firebase.initializeApp(firebase.app().options,'rank'),a=app.auth();
  await a.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  if(!a.currentUser)await a.signInAnonymously();
  return{D:app.database(),uid:a.currentUser.uid};
 }).catch(e=>{dbp=null;throw e}));
}
const okNm=nm=>(nm=(nm||'').trim())&&nm!='あなた'&&!/^ゲスト[0-9]*$/.test(nm)?nm:''; // 「ゲストN」は lobby.js が名前の無い人に付ける
// 順位で数えるゲーム（まとまりの終わりで1戦）と人数。置き場は rk2（12-16 本人：半荘で遊ぶのに1局ずつは意味がない。古い rk は消さずに残す）。s＝順位の合計、w＝1位の回数
const PL={riichi:4,riichi3:3,sichuan:4,hanafuda:2,daifugo:4},MON={poker:1,blackjack:1},base=k=>(PL[k.split('/')[0]]?'rk2/':'rk/')+k,lastP=k=>PL[k.split('/')[0]]||0;
const add=(k,nm,n,w,p,s)=>{const q=ld(Q,{}),c=q[k]||{nm,n:0,w:0,p:0};c.n+=n;c.w+=w;c.p+=Math.round(+p||0);if(lastP(k)){c.s=(c.s||0)+(s||lastP(k)*n);for(const j of [2,3])if(s==j&&lastP(k)>j)c['c'+j]=(c['c'+j]||0)+1}q[k]=c;sv(Q,q);flush()};
// 局の途中（結果が出る前）に毎回の描き直しで呼ぶ。最初の1回でその局を「始まった局」として端末に覚え（rank-open）、一人／オンラインをここで決める。
// 一人の局が終局せずに終わったら負け1と数える：次に別の局が始まったとき、または12時間たっても結果が来ないとき。
// （サーバーのルールは1回の書き込みで戦数が1以上増えるものしか通さないので、始まった時点では送らず、結果か負けが決まってから1戦として入れる）
// 局の見分けは S.rk（ここで付け、done で外す）。途中保存から戻った局は S.rk が同じなので数え直さない
// 1人対局は CPU の段ごとに分けて数える（s1 初級〜s4 達人）。段は各ゲームの「CPU：○○」のボタン #lvb から読む。
// CPU の段がそろっていない局（席ごと・混合）と人まねの CPU の局は段が決まらないので数えない。段は局の開始時で決め、途中で変えた局は数えない
const LVS=['初級','中級','上級','達人'];
const lvNow=()=>{const m=/^CPU：(.+)$/.exec(((document.getElementById('lvb')||{}).textContent||'').trim());return m?LVS.indexOf(m[1])+1:0};
const OLD=12*3600e3;
// オンラインの局を途中で抜けたら負け1（12-16 決定。負けそうな局を閉じて勝率を守るのを防ぐ）。
// オンラインの S は通信のたびに入れ替わり、局の見分け（S.rk）が当てにならないので、局の間は描くたびに '<game>#o' の時刻を新しくし、
// ページを開いている間は30秒ごとにも新しくする（考え込んで描かれない間も抜けにしない。手番の時計は無い）。ページを閉じて5分たった分を、次に開いたページ・ほかのタブが負け1にする。負けにした局は c=1 で残し、後から結果が来ても二重に数えない
const OG=5*60e3;
const beat=(o,g,nm,nw,b)=>{const id=g+'#o',r=o[id];if(r&&r.c){if(!nw)return;delete o[id]} // 負けにした局の続きは数えないまま。新しい局で外す
 if(!o[id])o[id]={ses:ME,k:g+'/o/'+key(nm),nm,t:0};o[id].ses=ME;o[id].t=Date.now();if(b>0)o[id].b=b};
const quit=o=>{let c=0;for(const id in o){const r=o[id];if(!id.endsWith('#o'))continue;
 if(r.c){if(Date.now()-r.t>OLD){delete o[id];c=1}continue}
 if(r.ses!=ME&&Date.now()-r.t>OG){add(r.k,r.nm,1,0,-(r.b||0)); // 抜けたらその局に賭けていた額を負け（12-16 決定。チップで並べるゲームで、負けそうな局を閉じて平均を守るのを防ぐ）
 r.c=1;r.t=Date.now();c=1}}return c};
const lose=(o,g)=>{const r=o[g];delete o[g];if(r.ch&&!r.x)add(r.k,r.nm,1,0,-(r.b||0))}; // o は呼んだ側が保存する。x＝数えない局
function live(game,nm,on,S,b){
 if(S)setTimeout(()=>live2(game,nm,on,S,b)); // 描いた直後に遊ぶ前の画面を開く・段のボタンを描き直すゲームがあるので、描き終えてから見る
}
function live2(game,nm,on,S,b){
 try{
 if(!(nm=okNm(nm))||document.querySelector('dialog#dlb[open]'))return; // 遊ぶ前の画面の裏の配りは数えない
 const lv=lvNow();
 const o0=ld(OP,{}),r0=o0[game];if(on&&S.rk&&r0&&r0.id==S.rk&&r0.ch){delete o0[game];sv(OP,o0);delete S.rk} // 卓に座る前の仮の1人の配りと同じ入れ物でオンラインが始まった：1人の覚えは負けにせず捨て、オンラインの局として覚え直す（点検役の指摘）
 if(S.rk&&S.rk==seen[game]){ // 同じ局：1人対局で段が変わったら、その局は数えない
  const o=ld(OP,{}),r=o[game];if(r&&r.id==S.rk&&!r.ch){quit(o);beat(o,game,nm,0,b);sv(OP,o);return} // オンラインで始まった局の続き
  if(!on){if(r&&r.id==S.rk&&r.ch&&!r.x&&r.lv!=lv){r.x=1;sv(OP,o)}else if(r&&r.id==S.rk&&b>0&&r.b!=b){r.b=b;sv(OP,o)}}
  return;
 }
 S.rk=S.rk||Date.now().toString(36)+Math.random().toString(36).slice(2,6);seen[game]=S.rk;
 const o=ld(OP,{});if(o[game]&&o[game].id==S.rk)return;
 if(o[game])lose(o,game); // 前の局は終局せずに終わった
 o[game]={id:S.rk,k:game+'/'+(on?'o':'s'+lv)+'/'+key(nm),nm,ch:!on,lv,x:!on&&!lv?1:0,t:Date.now(),b:b>0?b:0};quit(o);if(on)beat(o,game,nm,1,b);sv(OP,o);
 last=null;const e=document.querySelector('.rkr');if(e)e.remove(); // 次の局が始まったら結果の1行を消す
 }catch(e){}
}
const seen={};
function done(game,nm,{on,win,p,id,place,nc},S){
 try{
 if(!(nm=okNm(nm))||id==null)return; // id の無い結果は数えない（何度届いても1回にできないため）
 const ids=ld(IDS,[]),u=game+'/'+id;if(ids.includes(u)){if(on)try{resLine(game+'/o/'+key(nm))}catch(e){}return} // 同じ端末のほかのタブが数えた局：数えるのは1回のまま、成績の1行は出す（点検役の指摘）
 ids.push(u);sv(IDS,ids.slice(-100));
 const o=ld(OP,{}),r=o[game],me=r&&S&&r.id==S.rk;
 if(me)delete o[game];else if(r)lose(o,game); // 違う局の覚えは、その局が終局せずに終わった印
 const ob=o[game+'#o'];if(ob&&ob.ses==ME&&(on||me&&!r.ch)){delete o[game+'#o'];if(ob.c){sv(OP,o);if(S)delete S.rk;return}} // 抜けたとして負けにした局の結果は数えない
 quit(o);sv(OP,o);if(S)delete S.rk;
 if(nc||PL[game]&&!place)return; // 流れた局（マッコ）・順位を渡さない古い呼び方は数えない（局の覚えだけ消す）
 const lv=lvNow();
 if(me?r.x||(r.ch&&r.lv!=lv):!on&&!lv)return; // 段が決まらない・途中で段を変えた1人対局は数えない
 const k=me?r.k:game+'/'+(on?'o':'s'+lv)+'/'+key(nm);if(place)win=place==1;add(k,nm,1,win?1:0,p,place);const h=ld(HS,{});h[k]=((h[k]||'')+(place?String(place):win?'W':'L')).slice(-20);sv(HS,h);resLine(k); // 直近20局の勝ち負け（この端末だけ）
 }catch(e){} // 記録に失敗しても対局は続ける
}
// 結果の画面に、今の段（オンライン）の自分の成績1行と「ランキングを見る」を出す（定番アプリの結果画面と同じ）。
// 置き場は結果の板 #res（ブラックジャックは案内の #ms）。ゲームが描き直しても消えないよう、変わるたびに付け直す
let last=null,obs=null;
function resLine(k){
 const [g,m]=k.split('/'),R=document.getElementById('res'),M=document.getElementById('ms');if(!R&&!M)return;
 // 結果の板が出ていればそこ、出ていなければ案内 #ms（BJ・見せ合わずに終わったポーカーのハンド）
 last={g,m,h:''};const me=last,lab=m=='o'?'オンライン':LVS[m[1]-1];
 const put=()=>{const box=R&&!R.hidden?R:M;if(last!=me||!me.h||!box)return;const ex=document.querySelector('.rkr');if(ex){if(box.contains(ex))return;ex.remove()} /* 置き場が変わったら移す */const d=document.createElement('div');d.className='rkr';
  d.style.cssText='display:flex;flex:none;width:100%;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:8px 0 0;font-size:14px;font-weight:700';
  d.innerHTML=me.h+'<button type="button" style="border:1px solid currentColor;background:transparent;color:inherit;border-radius:999px;padding:4px 14px;font-size:13px;font-weight:700;min-height:44px;width:auto;margin:0;box-shadow:none">ランキングを見る</button>';
  d.querySelector('button').onclick=e=>{e.stopPropagation();show(g,m=='o'?'o':'s',m=='o'?0:+m[1])};
  const b=box.querySelector('.btns');b?box.insertBefore(d,b):(box.id=='ms'&&box.querySelector('p')||box).appendChild(d)}; // #ms は横並びなので文の段落の中へ
 const fill=c=>{const q=ld(Q,{})[k]||{n:0,w:0},n=(c.n||0)+q.n,w=(c.w||0)+q.w,sm=(c.s||0)+(q.s||0);if(lastP(k)){me.h=`<span>${lab}：${n.toLocaleString()}戦 平均${n?(sm/n).toFixed(2):'-'}位・1位 ${n?Math.round(100*w/n):0}%</span>`;put();return} // 送る前の分も足す
  const pp=(c.p||0)+(q.p||0);me.h=MON[g]?`<span>${lab}：${n.toLocaleString()}${/^(poker|blackjack)$/.test(g)?'ハンド':'局'} 1${/^(poker|blackjack)$/.test(g)?'ハンド':'局'}あたり ${n?sg1(pp/n):'-'}・勝率 ${n?Math.round(100*w/n):0}%</span>`:`<span>${lab}：${n.toLocaleString()}戦 ${w.toLocaleString()}勝（${n?Math.round(100*w/n):0}%）</span>`;put()};
 let f1=0;const f=c=>{if(!f1){f1=1;fill(c)}};setTimeout(()=>f({}),1500); // 電波が無いと読み込みが返らないので、1.5秒で手元の分だけ出す（後から届けば出し直さない）
 db().then(({D})=>D.ref(base(k)).once('value')).then(s=>f(s.val()||{}),()=>f({}));
 if(!obs){obs=new MutationObserver(()=>last&&last.put&&last.put());for(const b of [R,M])if(b)obs.observe(b,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']})}
 me.put=put;
}
// 12時間たっても結果の来ない一人の局は負け1（閉じたまま戻らなかった局）
function stale(){try{const o=ld(OP,{});let c=quit(o);for(const g in o)if(!g.endsWith('#o')&&!(Date.now()-o[g].t<OLD)){lose(o,g);c=1}if(c)sv(OP,o)}catch(e){}}
// たまった分を送る。送れた分だけ手元から引く（オフラインなら次に回す）
let busy=0,again=0;
const LOCKS=typeof navigator!='undefined'&&navigator.locks;
async function flush(){
 if(busy){again=1;return} // 送っている間に増えた分は、終わってから送る
 // 同じ端末で送るのは1タブだけ（2タブが同時に読んでから書くと片方の分が消える）。
 // Web Locks があればそれで（ブラウザが端末の全タブで1つだけ渡す）、無ければ localStorage の鍵（15秒たった鍵は持ち主が閉じたとみなす）
 busy=1;again=0;let more=0,wait=0;
 try{
  if(LOCKS)await LOCKS.request('rank-flush',{ifAvailable:true},async l=>{if(l)more=await send();else wait=1});
  else{const lk=ld(LK,null);if(lk&&lk.me!=ME&&Date.now()-lk.t<15000)wait=1;else{sv(LK,{me:ME,t:Date.now()});more=await send()}}
 }catch(e){more=0}finally{busy=0;if(!LOCKS&&(ld(LK,{})||{}).me==ME)sv(LK,null);if(wait||more||again)setTimeout(flush,wait?3000:more?1000:0)}
}
// たまった分を送る本体。まだ残りがあれば true
async function send(){
 let more=false;
  const q=ld(Q,{}),ks=Object.keys(q);if(!ks.length)return more;
  const{D,uid}=await db();
  let bad=null; // 1件が弾かれても（ルールの違い・通信）、その1件だけ列に残してほかのゲームの分は送る
  for(const k of ks)try{
   if(!LOCKS)sv(LK,{me:ME,t:Date.now()});
   const nk=k.split('/')[2],nm=q[k].nm;
   const ro=D.ref('ru/'+nk),o=(await ro.once('value')).val();
   if(o!=null&&o!=uid){ // ほかの端末の名前：数えられないので捨て、画面で知らせられるよう残す
    const q2=ld(Q,{});delete q2[k];sv(Q,q2);const t=ld(TK,[]);if(!t.includes(nm))sv(TK,[...t,nm]);continue;
   }
   if(o==null)await ro.set(uid); // 同時にほかの端末が取ったらルールで弾かれ、次の flush で上に入る
   sv(TK,ld(TK,[]).filter(x=>x!=nm));
   // 書くのはこの端末だけなので読んでから書く。ルールは1回に戦数1〜50増えるだけを通すので50局ずつ送る
   // 送る分は送る直前に手元を読み直して引き（待つ間に同じ端末のほかのタブが送った分は残っていない）、失敗したら戻す
   const q3=ld(Q,{}),d=q3[k];if(!d||d.n<=0)continue;
   const m=Math.min(d.n,50),x={n:m,w:Math.min(d.w,m),p:m==d.n?d.p:Math.round(d.p*m/d.n),s:m==d.n?d.s||0:Math.round((d.s||0)*m/d.n),c2:Math.min(d.c2||0,m),c3:Math.min(d.c3||0,m)};
   if(m<d.n){d.n-=m;d.w-=x.w;d.p-=x.p;if(d.s)d.s-=x.s;if(d.c2)d.c2-=x.c2;if(d.c3)d.c3-=x.c3;more=true}else delete q3[k];sv(Q,q3);
   const sub=()=>{const q4=ld(Q,{}),e=q4[k]||{nm,n:0,w:0,p:0};e.n+=x.n;e.w+=x.w;e.p+=x.p;if(x.s)e.s=(e.s||0)+x.s;for(const j of ['c2','c3'])if(x[j])e[j]=(e[j]||0)+x[j];q4[k]=e;sv(Q,q4)};
   try{const rr=D.ref(base(k)),c=(await rr.once('value')).val()||{},v={nm,n:(c.n||0)+x.n,w:(c.w||0)+x.w,p:(c.p||0)+x.p};if(lastP(k)){v.s=(c.s||0)+x.s;for(const j of ['c2','c3'])if(c[j]||x[j])v[j]=(c[j]||0)+x[j]}await rr.set(v)}
   catch(e){sub();throw e}
  }catch(e){bad=e}
  if(bad)throw bad;
 return more;
}
function list(game,m,cb){
 let off=()=>{},stop=0;
 db().then(({D})=>{if(stop)return;const r=D.ref(base(game+'/'+m)),h=s=>cb(Object.values(s.val()||{}).filter(x=>x&&x.nm&&x.n>0));r.on('value',h,()=>cb(null));off=()=>r.off('value',h)}).catch(()=>cb(null));
 return()=>{stop=1;off()};
}
// 直近の勝ち負けを丸で（定番アプリの「最近の対戦」）。サーバーには1局ごとの記録が無いので、この端末で遊んだ分だけ
const recent=k=>{const h=ld(HS,{})[k]||'';if(!h)return'';if(lastP(k)){const d=[...h].filter(c=>c>='1'&&c<='9').map(Number);if(!d.length)return'';const P=lastP(k),W=Math.max(d.length-1,1)*12,y=v=>(v-1)*12+6,x=i=>d.length>1?i*12:W/2; // 雀魂の「対戦記録」：1位〜ラスの段に点を打った折れ線（左が古い）
 return`<div class="rec"><span>対戦記録（直近${d.length}戦の順位。左が古い）</span><div class="rg"><span>${Array.from({length:P},(_,i)=>`<i>${i+1}位</i>`).join('')}</span><svg viewBox="-6 0 ${W+12} ${P*12}" preserveAspectRatio="none" aria-hidden="true">${Array.from({length:P},(_,i)=>`<line x1="-6" x2="${W+6}" y1="${y(i+1)}" y2="${y(i+1)}" stroke="#d3dde6" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}<polyline points="${d.map((v,i)=>x(i)+','+y(v)).join(' ')}" fill="none" stroke="#d9822b" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div></div>`}const w=[...h].filter(c=>c=='W').length;return`<div class="rec"><span>直近${h.length}${/^(poker|blackjack)$/.test(cur.g)?'ハンド':'局'} ${w}勝（${Math.round(100*w/h.length)}%）</span><span>${[...h].map(c=>`<i class="${c=='W'?'w':''}"></i>`).join('')}</span></div>`};
const taken=nm=>ld(TK,[]).includes((nm||'').trim());
// ランキングの画面。勝率の順位は MIN 戦以上の人だけ（少ない戦数の勝率は当てにならないため）。名前は人が入れたものなのでエスケープする
const MINg=g=>g=='poker'?100:30,GN={ddz:'闘地主',daifugo:'大富豪',poker:'ポーカー',blackjack:'ブラックジャック',hanafuda:'花札',matgo:'マッコ',riichi:'日本麻雀',riichi3:'三麻',sichuan:'四川麻雀'};
const WIN={ddz:'自分の側が勝った局',poker:'チップが増えたハンド',blackjack:'チップが増えたハンド',daifugo:'1位（大富豪）で上がった回。毎局の上がり順で数える（平均順位の小さい順）',hanafuda:'決めた月数（12か月など）を終えて点が上（平均順位の小さい順）',matgo:'上がった局（流れた局は数えない）',riichi:'1位（半荘・東風戦の終わりの順位で数える。平均順位の小さい順）',riichi3:'1位（半荘・東風戦の終わりの順位、3人。平均順位の小さい順）',sichuan:'1回の対局の終わりで1位（平均順位の小さい順）'};
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const pct=x=>x.n?(100*x.w/x.n).toFixed(1)+'%':'-';
const prc=x=>{const P=PL[cur.g];if(P>2&&!x.c2&&!x.c3)return`1位 ${pct(x)}`;const l=x.n-x.w-(P>2?x.c2||0:0)-(P>3?x.c3||0:0);return`1位 ${pct(x)}・ラス ${x.n?(100*l/x.n).toFixed(1)+'%':'-'}`},sg1=v=>(v>0?'+':'')+(Math.round(v*10)/10).toLocaleString(),sg=v=>(v>0?'+':'')+Math.round(v).toLocaleString(),sgc=v=>`<span class="${v>0?'pos':v<0?'neg':''}">${sg(v)}</span>`;
let dlg=null,cur={g:'ddz',m:'s',lv:4},stopL=()=>{},fold=0; // fold：ゲームの中から開いた＝そのゲームに絞り、ゲームの切り替えを畳む
// 並びは定番のランキング画面に合わせる：上に対象の切り替え（ゲームは横に流す1列、一人／オンラインは2択）、自分の順位のカード、
// 1行＝順位・名前（下に戦数と点）・勝率（大きく）。1〜3位は色の丸。長い名前は「…」で切る
const CSS=`#rkd{padding:0;overflow-x:hidden;width:min(440px,calc(100vw - 20px));height:min(680px,calc(100dvh - 20px));max-height:calc(100dvh - 20px);color:#16222c}
#rkd .rkh{position:sticky;top:0;z-index:1;background:#fff;padding:12px 12px 6px;border-bottom:1px solid #e3e9ef}
@media (max-height:500px){#rkd{width:min(760px,calc(100vw - 20px))}#rkd[open]{display:grid;grid-template-columns:minmax(230px,40%) 1fr;overflow:hidden}#rkd .rkh{position:static;overflow-y:auto;border-bottom:0;border-right:1px solid #e3e9ef}#rkd .rkb{overflow-y:auto}#rkd .rkg{grid-template-columns:1fr 1fr}#rkd .rkt h2{font-size:20px}} /* 横画面は左に切り替え、右に表（上に積むと表が1行も見えない） */
#rkd .rkt{display:flex;align-items:center;justify-content:space-between;margin:0 0 6px}
#rkd .rkt h2{margin:0;font-size:24px;line-height:1.1}
#rkd .btns{display:flex;margin-top:14px}#rkd #rkx{flex:1;background:#1f5f9a;color:#fff;box-shadow:none;border:0;border-radius:14px;min-height:44px;font-weight:800}
#rkd .rkg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:2px 0 6px;margin:0}#rkd .rkg button{width:100%!important;padding:6px 4px!important}
#rkd .rkg::-webkit-scrollbar{display:none}
#rkd .rec{margin-top:6px;font-size:12px;color:#5a6a78}#rkd .rec span{display:flex;gap:2px;margin-top:2px}#rkd .rec i{flex:0 1 8px;min-width:3px;height:8px;border-radius:2px;background:#c9d4de}#rkd .rec i.w{background:#1f5f9a}#rkd .rec .rg{display:flex;gap:6px;margin-top:4px;position:relative}#rkd .rec .rg>span:first-child{display:flex;flex-direction:column;justify-content:space-between;gap:0;margin:0;font-size:12px;line-height:14px}#rkd .rec .rg>span i{font-style:normal;background:none;height:auto;min-width:0;flex:none;border-radius:0}#rkd .rec .rg svg{flex:1;height:auto;min-height:36px;display:block}
#rkd .few{margin-top:6px;font-size:13px;font-weight:700;color:#8a5a00}#rkd .few b{display:block;height:6px;margin-top:4px;border-radius:3px;background:#d3dde6;overflow:hidden}#rkd .few i{display:block;height:100%;background:#f0b429}
#rkd .rkg button,#rkd .rkm button,#rkd .rka{flex:none;border:1px solid #c9d4de;background:#fff;color:#16222c;border-radius:999px;padding:6px 12px;font-size:14px;font-weight:700;min-height:44px;box-shadow:none;width:auto;margin:0}
#rkd .rkg button.sel,#rkd .rkm button.sel{background:#1f5f9a;border-color:#1f5f9a;color:#fff}
#rkd .rkm{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid #c9d4de;border-radius:999px;overflow:hidden}
#rkd .rkm button{border:0;border-radius:0}
#rkd .rkv{grid-template-columns:repeat(4,1fr) 1.4fr}#rkd .rka{font-size:13px;padding:6px 12px}#rkd .rkt h2{min-width:0;word-break:keep-all;overflow-wrap:anywhere}#rkd #rkme:empty{display:none}#rkd #rkme{margin-top:10px}#rkd .pos{color:#1a7f37}#rkd .neg{color:#c0392b}#rkd li.fw{opacity:.62}#rkd li.fw.me{opacity:1}#rkd .rkc{font-size:12px;color:#5a6a78;margin:6px 0 2px 4px}
#rkd .mine{flex-wrap:wrap}#rkd .rkn{display:flex;gap:6px;flex:1 0 100%;max-width:100%;box-sizing:border-box}#rkd .rkn input{flex:1;min-width:0;min-height:44px;box-sizing:border-box;font-size:16px;padding:6px 8px;border:1px solid #c9d4de;border-radius:8px}#rkd .rkn button{flex:none;width:auto;min-height:44px;margin:0;padding:6px 14px;border:0;border-radius:8px;background:#1f5f9a;color:#fff;font-weight:700;box-shadow:none}
#rkd .rkv button{padding:5px 0;font-size:13px;min-width:0}
#rkd .rkb{padding:8px 12px 12px}#rkd .rkw{margin:2px 4px 8px;font-size:16px;font-weight:800;color:#1f5f9a}#rkd .rkn input{background:#fff;color:#16222c}
#rkd .mine{display:flex;align-items:center;gap:12px;background:#eef3f8;border-radius:12px;padding:10px 12px;margin:0 0 8px}
#rkd .mine .rk{font-size:26px;font-weight:800;min-width:3.2em;text-align:center;line-height:1.1}
#rkd .mine .rk small{display:block;font-size:12px;font-weight:600;color:#5a6a78}
#rkd .mine .st{flex:1;font-size:14px;line-height:1.5;min-width:0;position:static;transform:none;display:block;width:auto;z-index:auto;text-align:left;align-items:initial;gap:0}
#rkd .mine .st b{font-size:15px}
#rkd .cap{display:flex;justify-content:space-between;font-size:12px;color:#5a6a78;padding:4px 4px 2px;border-bottom:1px solid #e3e9ef}
#rkd ol{list-style:none;margin:0;padding:0}
#rkd li{display:flex;align-items:center;gap:10px;padding:7px 4px;border-bottom:1px solid #eef1f4}
#rkd li.me{background:#fff4c7}
#rkd li .no{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;color:#3a4a58}
#rkd li .no.m1{background:#f2c94c;color:#5a4300}#rkd li .no.m2{background:#cfd6dd;color:#33414d}#rkd li .no.m3{background:#e0a878;color:#5a2e0a}
#rkd li .nm{flex:1;min-width:0}
#rkd li .nm b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}
#rkd li .nm small{font-size:12px;color:#5a6a78}
#rkd li .wr{flex:none;font-size:17px;font-weight:800;text-align:right;min-width:4.2em}
#rkd h3{font-size:14px;margin:14px 0 0;color:#3a4a58}
#rkd .note{font-size:12px;color:#5a6a78;margin:10px 4px 0;line-height:1.5}
#rkd .empty{padding:18px 4px;text-align:center;color:#5a6a78}`;
function show(game,m,lv){
 if(!dlg||!dlg.open)fold=!!GN[game];if(GN[game])cur.g=game;if(m=='s'||m=='o')cur.m=m;if(lv>=1&&lv<=4)cur.lv=+lv;
 if(!dlg){
  const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
  dlg=document.createElement('dialog');dlg.id='rkd';document.body.appendChild(dlg);
  dlg.addEventListener('click',e=>{const b=e.target.closest('button');if(b){
   if(b.dataset.all){fold=0;show()}else if(b.dataset.g)show(b.dataset.g);else if(b.dataset.m)show(null,b.dataset.m,+b.dataset.lv||0);else if(b.dataset.lv)show(null,null,+b.dataset.lv);else if(b.id=='rkx')dlg.close()}
   else if(e.target==dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}}); // 枠の外を押したときだけ閉じる（板の中の余白も target は dlg になる）
  dlg.addEventListener('submit',e=>{e.preventDefault();const v=e.target.querySelector('input').value.trim().slice(0,8);if(!okNm(v))return;
   try{localStorage.setItem('ddz-nm',v)}catch(x){}const ni=document.getElementById('nmi');if(ni)ni.value=v;show()}); // 遊ぶ前の画面の名前欄（#nmi）にも入れる
  dlg.addEventListener('close',()=>{stopL();stopL=()=>{}});
  try{matchMedia('(max-height:500px)').addEventListener('change',()=>{if(dlg.open)show()})}catch(e){} // 縦横を変えたら自分のカードの置き場を変える
 }
 const MIN=MINg(cur.g),MO=!!MON[cur.g],U=/^(poker|blackjack)$/.test(cur.g)?'ハンド':'局';
 const tab=(k,v,lab)=>`<button type="button" class="${cur[k]==v?'sel':''}" data-${k}="${v}">${lab}</button>`;
 const tm=(m,lv,lab)=>`<button type="button" class="${cur.m==m&&(m=='o'||cur.lv==lv)?'sel':''}" data-m="${m}" data-lv="${lv}">${lab}</button>`;
 dlg.innerHTML=`<div class="rkh"><div class="rkt"><h2>${fold?GN[cur.g]+'の<wbr>':''}ランキング</h2>${fold?'<button type="button" class="rka" data-all="1">ほかのゲーム</button>':''}</div>
  ${fold?'':`<div class="rkg">${Object.keys(GN).map(g=>tab('g',g,GN[g])).join('')}</div>`}
  <div class="rkc">1人（CPU の強さ別）・オンライン対戦</div><div class="rkm rkv">${LVS.map((x,i)=>tm('s',i+1,x)).join('')}${tm('o',0,'オンライン')}</div><div id="rkme"></div></div>
  <div class="rkb"><div id="rkl"><p class="empty">読み込んでいます…</p></div>
  <p class="note">勝ち＝${WIN[cur.g]}。順位は${PL[cur.g]?'平均順位の小さい順':MO?`1${U}あたりの収支（チップの増減÷${U}数）の多い順`:'勝率の高い順'}で、${MIN}${MO?U:'戦'}以上の人だけ（少ない戦数はぶれるため）。1人対局は CPU の段ごとに数えます（局の始めの段。途中で段を変えた局・段がそろっていない局・人まねの CPU の局は数えません）。名前を付けて遊ぶと数えます。</p><div class="btns"><button type="button" id="rkx">閉じる</button></div></div>`;
 if(!dlg.open)try{dlg.showModal()}catch(e){dlg.show()}
 stopL();const g=cur.g,md=cur.m,lw=cur.lv;
 stopL=list(g,md=='s'?'s'+lw:'o',a=>{if(!dlg.open||g!=cur.g||md!=cur.m||lw!=cur.lv)return;const el=dlg.querySelector('#rkl');
  let me='';try{me=(localStorage.getItem('ddz-nm')||'').trim()}catch(e){}
  if(!a){el.innerHTML='<p class="empty">接続できませんでした。電波のあるところで開き直してください</p>';return}
  const mine=a.find(x=>x.nm==me);
  const R2=!!PL[g],av=x=>(x.s||PL[g]*x.n)/x.n,pn=x=>(x.p||0)/x.n,top=a.filter(x=>x.n>=MIN).sort(R2?(x,y)=>av(x)-av(y)||y.n-x.n:MO?(x,y)=>pn(y)-pn(x)||y.n-x.n:(x,y)=>y.w/y.n-x.w/x.n||y.n-x.n),few=a.filter(x=>x.n<MIN).sort((x,y)=>y.n-x.n);
  const row=(x,r)=>`<li class="${x.nm==me?'me':''}${r?'':' fw'}"><span class="no${r&&r<=3?' m'+r:''}">${r||'-'}</span><span class="nm"><b>${esc(x.nm)}</b><small>${x.n.toLocaleString()}${MO?U:'戦'} ${R2?`1位 ${pct(x)}`:`${MO?`勝率 ${pct(x)}`:`${x.w.toLocaleString()}勝`}・収支 ${sgc(x.p||0)}`}${r?'':`・あと${MIN-x.n}${MO?U:'戦'}`}</small></span><span class="wr">${R2?av(x).toFixed(2)+'位':MO?sg1(pn(x)):pct(x)}</span></li>`;
  const cap=`<div class="cap"><span>順位・名前（${MIN}${MO?U:'戦'}以上）</span><span>${R2?'平均順位':MO?`1${U}の収支`:'勝率'}</span></div>`;
  const card=(rk,sub,st)=>`<div class="mine">${rk?`<div class="rk">${rk}<small>${sub}</small></div>`:''}<div class="st">${st}</div></div>`;
  const land=matchMedia('(max-height:500px)').matches,me2=dlg.querySelector('#rkme');
  const mc=(okNm(me)==''?card(0,'','名前を付けると、次の局からあなたの成績も数えます').replace(/<\/div>$/,'<form class="rkn"><input maxlength="8" placeholder="名前（8文字まで）" aria-label="名前"><button>決める</button></form></div>')
    :taken(me)?card(0,'',`「${esc(me)}」の成績はほかの端末で記録しています。この端末では数えられないので、別の名前にしてください`)
    :!mine?card(0,'',`まだ記録がありません。${GN[g]}を${md=='s'?`1人（CPU ${LVS[lw-1]}）で`:'オンラインで'}遊ぶと、ここに出ます`)
    :card(mine.n>=MIN?`${top.indexOf(mine)+1}位`:0,mine.n>=MIN?`${top.length}人中`:'順位まだ',`<b>${esc(me)}</b><br>${mine.n.toLocaleString()}${MO?U:'戦'} ${R2?`平均 ${av(mine).toFixed(2)}位・${prc(mine)}`:MO?`1${U}あたり ${sg1(pn(mine))}・勝率 ${pct(mine)}`:`${mine.w.toLocaleString()}勝・勝率 ${pct(mine)}`}${R2?'':`<br>収支 ${sgc(mine.p||0)}`}`+recent(g+'/'+(md=='s'?'s'+lw:'o')+'/'+key(me))+(mine.n<MIN?`<div class="few">あと${MIN-mine.n}${MO?U:'戦'}で順位に載ります（${mine.n}/${MIN}）<b><i style="width:${Math.round(100*mine.n/MIN)}%"></i></b></div>`:'')))
;if(me2)me2.innerHTML=land?mc:'';
  el.innerHTML=`<p class="rkw">${GN[g]}・${md=='s'?`1人（CPU ${LVS[lw-1]}）`:'オンライン対戦'}の順位</p>`+(land?'':mc)
   +(top.length?cap+`<ol>${top.map((x,i)=>row(x,i+1)).join('')}</ol>`:'')
   +(few.length?`<h3>${MIN}${MO?U:'戦'}未満（順位はまだ。戦数の多い順）</h3><ol>${few.map(x=>row(x,0)).join('')}</ol>`:'')
   +(a.length?'':`<p class="empty">まだだれの記録もありません</p>`);
 });
}
window.RANK={done,live,list,taken,flush,key,show};
addEventListener('online',flush);setInterval(()=>{try{const o=ld(OP,{});let c=0;for(const id in o)if(id.endsWith('#o')&&o[id].ses==ME&&!o[id].c){o[id].t=Date.now();c=1}if(c)sv(OP,o)}catch(e){}},30e3);setTimeout(()=>{stale();flush()},3000);
})();
