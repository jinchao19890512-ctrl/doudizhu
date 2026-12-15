// 人の成績（ランキング用、全ゲーム共通）。勝ちの決め方は _台帳\資料\ranking.md
// 置き場：rk/<game>/<s|o>/<名前のキー> = {nm:名前, n:戦数, w:勝ち数, p:点・チップの増減の合計}  s＝一人（CPU 相手）、o＝オンライン（ほかに人がいた局）
//        ru/<名前のキー> = その名前を最初に記録した端末の uid（ほかの端末からは同じ名前の成績に書けない）
// 使い方：
//  RANK.done(game,nm,{on,win,p,id}) … 人が1局（1回）終えたときに呼ぶ。on＝ほかの席に人がいたか、win＝勝ったか、p＝点の増減、
//                                      id＝その局だけの値（同じ id は2回数えない。オンラインで同じ結果が何度届いても1回）
//  RANK.list(game,m,cb)  … cb([{nm,n,w,p}]) を変わるたびに呼ぶ。止めるときは戻り値の関数を呼ぶ
//  RANK.taken(nm)        … その名前がほかの端末の持ち物で、ここでは数えられないなら true
// 名前が空・「あなた」・「ゲスト」のときは数えない（だれの成績か分からないため）
(()=>{
const Q='rank-q',IDS='rank-ids',TK='rank-taken';
const key=nm=>encodeURIComponent(nm).replace(/[.%]/g,c=>c=='.'?'_2E':'_'); // mimic.js と同じ
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
// 対局の通信はタブごとに別人（SESSION）なので、成績には端末に残る別の匿名ログインを使う
let dbp=null;
function db(){
 return dbp||(dbp=Promise.resolve().then(()=>{const f=window.NET?NET.fb:window.fb;if(typeof f!='function')throw Error('fb がまだ無い');return f()}).then(async()=>{
  const app=firebase.apps.find(a=>a.name=='rank')||firebase.initializeApp(firebase.app().options,'rank'),a=app.auth();
  await a.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
  if(!a.currentUser)await a.signInAnonymously();
  return{D:app.database(),uid:a.currentUser.uid};
 }).catch(e=>{dbp=null;throw e}));
}
function done(game,nm,{on,win,p,id}){
 try{
 nm=(nm||'').trim();if(!nm||nm=='あなた'||nm=='ゲスト'||id==null)return; // id の無い結果は数えない（何度届いても1回にできないため）
 const ids=ld(IDS,[]),u=game+'/'+id;if(ids.includes(u))return;ids.push(u);sv(IDS,ids.slice(-100));
 const q=ld(Q,{}),k=game+'/'+(on?'o':'s')+'/'+key(nm),c=q[k]||{nm,n:0,w:0,p:0};
 c.n++;c.w+=win?1:0;c.p+=Math.round(+p||0);q[k]=c;sv(Q,q);flush();
 }catch(e){} // 記録に失敗しても対局は続ける
}
// たまった分を送る。送れた分だけ手元から引く（オフラインなら次に回す）
let busy=0;
async function flush(){
 if(busy)return;busy=1;let more=0;
 try{
  const q=ld(Q,{}),ks=Object.keys(q);if(!ks.length)return;
  const{D,uid}=await db();
  for(const k of ks){
   const d=q[k],nk=k.split('/')[2];
   const ro=D.ref('ru/'+nk),o=(await ro.once('value')).val();
   if(o!=null&&o!=uid){ // ほかの端末の名前：数えられないので捨て、画面で知らせられるよう残す
    const q2=ld(Q,{});delete q2[k];sv(Q,q2);const t=ld(TK,[]);if(!t.includes(d.nm))sv(TK,[...t,d.nm]);continue;
   }
   if(o==null)await ro.set(uid); // 同時にほかの端末が取ったらルールで弾かれ、次の flush で上に入る
   sv(TK,ld(TK,[]).filter(x=>x!=d.nm));
   // 書くのはこの端末だけなので読んでから書く。ルールは1回に戦数1〜50増えるだけを通すので50局ずつ送る
   // 送る分は先に手元から引き、失敗したら戻す（同じ端末のほかのタブが同じ分を送らないように）
   const m=Math.min(d.n,50),x={n:m,w:Math.min(d.w,m),p:m==d.n?d.p:Math.round(d.p*m/d.n)};
   const sub=sg=>{const q3=ld(Q,{}),e=q3[k]||{nm:d.nm,n:0,w:0,p:0};e.n-=sg*x.n;e.w-=sg*x.w;e.p-=sg*x.p;if(e.n<=0)delete q3[k];else q3[k]=e;sv(Q,q3)};
   sub(1);
   try{const rr=D.ref('rk/'+k),c=(await rr.once('value')).val()||{};await rr.set({nm:d.nm,n:(c.n||0)+x.n,w:(c.w||0)+x.w,p:(c.p||0)+x.p})}
   catch(e){sub(-1);throw e}
   if(m<d.n)more=1;
  }
 }catch(e){}finally{busy=0;if(more)setTimeout(flush,1000)}
}
function list(game,m,cb){
 let off=()=>{},stop=0;
 db().then(({D})=>{if(stop)return;const r=D.ref(`rk/${game}/${m}`),h=s=>cb(Object.values(s.val()||{}).filter(x=>x&&x.nm&&x.n>0));r.on('value',h,()=>cb([]));off=()=>r.off('value',h)}).catch(()=>cb([]));
 return()=>{stop=1;off()};
}
const taken=nm=>ld(TK,[]).includes((nm||'').trim());
window.RANK={done,list,taken,flush,key};
addEventListener('online',flush);setTimeout(flush,3000);
})();
