// 人のまね CPU（全ゲーム共通）。人の打ち方が各段の CPU とどれだけ一致したかの「数」だけを集め、その割合で段を選んで打つ
// 置き場：prof/<game>/<名前のキー> = {nm:名前, n:手数, m:[初級,中級,上級,達人の一致数], x:どれとも違った数（m は段の数ぶん。達人のあるゲームは4つ）, f:{癖の名前:数}}
// 使い方：
//  MIMIC.record(game,name,{human:人の手, lv:[初級の手,中級の手,上級の手(,達人の手)], f:{pass:1,...}})
//      … 人が1手打つたびに呼ぶ（打つ前の局面で各段の CPU が選ぶ手を lv に入れる）。手は札の配列か null（パス）など
//  MIMIC.list(game,cb)  … cb([{nm,n,m,x,f}]) を、MIMIC.MIN 手以上たまった人について変わるたびに呼ぶ
//  MIMIC.pick(game,name) … 段の番号（0〜3）を一致の割合に比例して返す（どれとも違った分は 0＝初級）。まだ読めていなければ 1
//  MIMIC.prof(game,name) … 集まった数（f を各ゲームで使うとき）。無ければ null
// 名前が空・「あなた」のときは記録しない（だれのまねか分からないため）
(()=>{
const MIN=200,Q='mimic-q',cache={};
const key=nm=>encodeURIComponent(nm).replace(/[.%]/g,c=>c=='.'?'_2E':'_');
// 1拍おいて呼ぶ：闘地主は fb をページの後ろで宣言するので、読み込み中に呼ぶとまだ無い。失敗しても投げずに reject で返す
const db=()=>Promise.resolve().then(()=>{const f=window.NET?NET.fb:window.fb;if(typeof f!='function')throw Error('fb がまだ無い');return f()});
// 手が同じか：配列はソートして比べる（札の並び順の違いは同じ手）
const norm=a=>Array.isArray(a)?JSON.stringify(a.slice().sort()):JSON.stringify(a===undefined?null:a);
const load=()=>{try{return JSON.parse(localStorage.getItem(Q))||{}}catch(e){return{}}};
const store=q=>{try{localStorage.setItem(Q,JSON.stringify(q))}catch(e){}};
const add=(a,b,sg=1)=>{
 a=a||{};const r={nm:b.nm||a.nm,n:(a.n||0)+sg*b.n,m:[...Array(Math.max((a.m||[]).length,b.m.length)).keys()].map(i=>((a.m||[])[i]||0)+sg*(b.m[i]||0)),x:(a.x||0)+sg*b.x,f:{...(a.f||{})}};
 for(const k in b.f)r.f[k]=(r.f[k]||0)+sg*b.f[k];
 return r;
};
function record(game,nm,{human,lv,f}){
 nm=(nm||'').trim();if(!nm||nm=='あなた'||/^ゲスト[0-9]*$/.test(nm)||!lv)return;
 const h=norm(human),hit=lv.map(c=>norm(c)==h?1:0),d={nm,n:1,m:hit,x:hit.some(v=>v)?0:1,f:{}};
 for(const k in f||{})if(typeof f[k]=='number'&&/^[a-z0-9]{1,12}$/.test(k))d.f[k]=f[k];
 const q=load(),id=game+'/'+key(nm);q[id]=add(q[id],d);store(q);flush();
}
// たまった分を送る。送れた分だけ手元から引く（オフラインなら次に回す）
let busy=0;
function flush(){
 if(busy)return;busy=1;
 let q,ids;try{q=load();ids=Object.keys(q)}catch(e){ids=[]}
 if(!ids.length){busy=0;return}
 db().then(D=>Promise.all(ids.map(id=>{const d=q[id];
  return D.ref('prof/'+id).transaction(c=>add(c,d)).then(r=>{if(r.committed){const q2=load();q2[id]=add(q2[id],d,-1);if(q2[id].n<=0)delete q2[id];store(q2)}});
 }))).catch(()=>{}).finally(()=>{busy=0});
}
function list(game,cb){
 let off=()=>{};
 db().then(D=>{const r=D.ref('prof/'+game),h=s=>{const v=s.val()||{};cache[game]=v;cb(Object.values(v).filter(p=>p&&p.n>=MIMIC.MIN&&p.nm))};r.on('value',h,()=>cb([]));off=()=>r.off('value',h)}).catch(()=>cb([]));
 return()=>off();
}
const prof=(game,nm)=>(cache[game]||{})[key(nm)]||null;
function pick(game,nm){
 const p=prof(game,nm);if(!p||!p.n)return 1;
 const m=p.m||[],w=[0,1,2,3].map(i=>(m[i]||0)+(i?0:p.x||0)),t=w[0]+w[1]+w[2]+w[3];
 if(!t)return 0;
 let r=Math.random()*t;for(let i=0;i<4;i++){if((r-=w[i])<0)return i}
 return w[3]?3:2;
}
window.MIMIC={record,list,pick,prof,flush,key,MIN};
addEventListener('online',flush);setTimeout(flush,3000);
})();
