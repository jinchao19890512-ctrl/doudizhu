// 全ゲーム共通の通信（Firebase Realtime Database）。闘地主（ddz.html）の作りを一般化したもの
// 置き場：g/<game>/seat/<卓>/<席> = {uid,nm}、g/<game>/st/<卓> = {v,j}、on/<game>/<uid> = 時刻（今遊んでいる人）
// 使い方：
//  NET.here(game)                      … このページで遊んでいる印を付ける（閉じたら消える）。トップの「今◯人」に数えられる
//  NET.counts(cb)                      … cb({ddz:2,daifugo:0,...}) を人数が変わるたびに呼ぶ（トップ画面用）
//  NET.lobby(game,cb)                  … cb(卓ごとの席の中身 or null, エラー文) を変わるたびに呼ぶ。止めるときは戻り値の関数を呼ぶ
//  const T=await NET.join(game,t,nSeats,name,{seats,state,lost})
//                                      … 空いた席に座る。T.me＝自分の席番号（満席なら null）
//                                        seats(配列) は席が変わるたび、state(d) は卓の状態が届くたび（d は null か {v,j}）
//                                        lost() は席をほかの人に取られたとき
//  T.push(S)                           … 卓の状態を送る（版 S.v が届いている版と同じときだけ。負けたら state(届いた状態,true)）
//  T.stamp(k)                          … 席の下 sp に {k,at:サーバー時刻} を書く（スタンプ・掛け声。卓の状態 push とは別の口なので打牌とぶつからない）。ほかの人には seats(配列) の各席の .sp で届く
//  T.leave()                           … 席を立つ
(()=>{
const FB={apiKey:'AIzaSyA1c152NDK340kwjV13qjIMP6agDo48y5c',authDomain:'doudizhu-90e0d.firebaseapp.com',databaseURL:'https://doudizhu-90e0d-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'doudizhu-90e0d',appId:'1:1017983262799:web:041c121bda7c2d9a2f8a3a'};
const GAMES=['ddz','daifugo','poker','hanafuda','matgo','riichi','sichuan','blackjack'];
let fbp=null;
function fb(){
 return fbp||(fbp=new Promise((ok,ng)=>{
  if(window.claude)return ng(); // claude.ai の中では通信しない
  if((/^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname)||location.protocol=='file:')&&!window.FAKEFB)return ng(Error('手元のページからは本番に書かない')); // 試しの自動対局が本番に入ったため（12-16）。手元の試しは偽 DB・偽 net.js で
  if(window.firebase&&firebase.database)return ok();
  const src=['app','auth','database'].map(x=>`https://www.gstatic.com/firebasejs/10.12.2/firebase-${x}-compat.js`);
  const load=i=>{if(i==src.length)return ok();const el=document.createElement('script');el.src=src[i];el.onload=()=>load(i+1);el.onerror=ng;document.head.appendChild(el)};
  load(0);
 }).then(async()=>{
  if(!firebase.apps.length)firebase.initializeApp(FB);
  const a=firebase.auth();
  await a.setPersistence(firebase.auth.Auth.Persistence.SESSION); // タブごとに別の人として座れる
  if(!a.currentUser)await a.signInAnonymously();
  return firebase.database();
 }).catch(e=>{fbp=null;throw e}));
}
const uid=()=>firebase.auth().currentUser.uid;
// 同時に送って負けたとき、直前に画面を触っていた人にだけ知らせる（CPU の手が負けた端末には出さない）。送り直さない：新しい局面ではその操作が出せないことがある
let tap=0;addEventListener('pointerdown',()=>{tap=Date.now()},true);
function toast(t){const el=document.createElement('div');el.setAttribute('role','status');el.textContent=t;el.style.cssText='position:fixed;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);max-width:min(92vw,420px);padding:10px 14px;border-radius:10px;background:rgba(20,30,45,.92);color:#fff;font-size:14px;line-height:1.5;z-index:9999;text-align:center';document.body.appendChild(el);setTimeout(()=>el.remove(),4000)}
// 人数は卓に座っている人だけ数える（ページを開いただけ・試験のタブは数えない）。here は前の版との互換のため残す
function here(game){return Promise.resolve()}
function counts(cb){
 fb().then(db=>{const o={};for(const g of GAMES){o[g]=0;db.ref(g=='ddz'?'seat':`g/${g}/seat`).on('value',s=>{const u=new Set();for(const t of Object.values(s.val()||{}))for(const x of Object.values(t||{}))if(x&&x.uid)u.add(x.uid);o[g]=u.size;cb({...o})},()=>cb(null))}})
  .catch(()=>cb(null));
}
function lobby(game,cb){
 let ref=null,stop=0;
 fb().then(db=>{if(stop)return;ref=db.ref(`g/${game}/seat`);ref.on('value',s=>cb(s.val()||{}),()=>cb(null,'接続できませんでした'))})
  .catch(()=>cb(null,window.claude?'この版では使えません（公開版のページをご利用ください）':'接続できませんでした（1人での対局は可能です）'));
 return()=>{stop=1;if(ref)ref.off()};
}
async function join(game,t,nSeats,name,h){
 const db=await fb(),me0=uid(),base=`g/${game}`;
 let me=null;
 for(let n=0;n<nSeats&&me==null;n++){const r=await db.ref(`${base}/seat/${t}/${n}`).transaction(c=>c&&c.uid!=me0?undefined:{uid:me0,nm:name});if(r.committed)me=n}
 if(me==null)return{me:null};
 // 誰もいない卓に座ったら、前の対局の状態を消して新しく始める（ロビーの「空席（着席するとCPU◯人と開始）」どおり）
 {const v=(await db.ref(`${base}/seat/${t}`).once('value')).val()||{};if(!Object.values(v).some(x=>x&&x.uid!=me0))await db.ref(`${base}/st/${t}`).remove()}
 const sr=db.ref(`${base}/seat/${t}/${me}`),cr=db.ref('.info/connected'),tr=db.ref(`${base}/seat/${t}`),st=db.ref(`${base}/st/${t}`);
 let alive=1,first=1;
 // 席は uid が自分のときだけ消す（つながり直す間に座った人の席を消さない）。c が空なら null を書き、サーバーと違えば取り直して比べ直す
 const T={me,t,leave(){if(!alive)return;alive=0;cr.off('value',onc);tr.off();st.off();sr.onDisconnect().cancel();sr.transaction(c=>!c||c.uid==me0?null:undefined)},
  stamp(k){if(alive)sr.child('sp').set({k:String(k).slice(0,20),at:firebase.database.ServerValue.TIMESTAMP}).catch(()=>{})},
  push(S){
   const v0=S.v||0;S.v=v0+1;
   const j=JSON.stringify(S,(k,x)=>k=='sel'||k=='hideRes'?undefined:x);
   st.transaction(c=>(c?c.v:0)==v0?{v:v0+1,j}:undefined,(e,ok,snap)=>{if(!ok&&alive){h.state(snap&&snap.val(),true);if(Date.now()-tap<3000)toast('ほかの方の操作と重なったため、今の操作は反映されませんでした。もう一度お願いします')}},false);
  }};
 // アプリを閉じたら席は空く（CPU に戻る）。つながり直したら席を取り直す
 const onc=async x=>{
  if(!x.val()||!alive)return;
  const r=await sr.transaction(c=>c&&c.uid!=me0?undefined:{uid:me0,nm:name});
  if(!alive)return;
  if(!r.committed){T.leave();return h.lost&&h.lost()}
  sr.onDisconnect().remove();
 };
 cr.on('value',onc);
 tr.on('value',s=>{const v=s.val()||{};h.seats([...Array(nSeats)].map((_,i)=>v[i]||null));if(first){first=0;st.on('value',x=>alive&&h.state(x.val()))}});
 return T;
}
window.NET={fb,here,counts,lobby,join,GAMES,uid:()=>{try{return uid()}catch(e){return null}}};
})();
