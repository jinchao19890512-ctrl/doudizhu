// 全ゲーム共通の入口の板（案A）。各ゲームの #dlb を同じ並びに組み直すだけで、lobby()・join()・保存のキーはゲームのまま使う
// 並び：ゲーム名 → 1人で（ゲームの設定・CPU の強さ・主ボタン）→ オンライン（卓）→ 名前・テーマ（たたむ）→ ‹ ほかのゲーム
// 結果の板には「やめてトップへ」を足す。トップの「最近遊んだ」のため、開いたゲームを hub-last に残す
(()=>{
// ── 板の外（あいている所）を押したら閉じる（12-16 本人）。閉じてよいかはゲームの cancel に聞く（入口の板は対局前は閉じない）──
document.addEventListener('click',e=>{const g=e.target;if(!(g instanceof HTMLDialogElement)||!g.open)return;const r=g.getBoundingClientRect();
 if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;
 if(g.dispatchEvent(new Event('cancel',{cancelable:true})))g.close()});
const d=document.getElementById('dlb');if(!d)return;
// ── 上の列（手本：欢乐斗地主＝左上に退出1つ・右上の端に「更多」、雀魂＝右上に「設定」1つ）。左上「‹」で入口の板、右上「≡」1つ。
//    最初から・CPU の強さ・ルール・成績・音はメニューの中。ゲームのボタンはそのまま移すので、ゲーム側の処理は変わらない ──
const top=document.getElementById('top');
if(top){
 const lb=top.querySelector('#lob');if(lb){lb.textContent='‹';lb.setAttribute('aria-label','ロビー')}
 const hm=document.createElement('button');hm.className='sm';hm.id='hm';hm.type='button';hm.textContent='≡';hm.setAttribute('aria-label','メニュー');
 const md=document.createElement('dialog');md.id='hmd';
 for(const id of ['rst','lvb','rules']){const b=top.querySelector('#'+id);if(b)md.appendChild(b)}
 top.appendChild(hm);document.body.appendChild(md);
 hm.onclick=()=>md.open?md.close():md.showModal();
 md.addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>{if(md.open)md.close()},0)}); // 選んだら閉じる
 window.HUB=Object.assign(window.HUB||{},{menu(nm,fn){const b=document.createElement('button');b.type='button';b.className='sm';b.textContent=nm;b.onclick=()=>{const r=fn();if(typeof r=='string')b.textContent=r};md.appendChild(b);return b}});
 // 横画面は、ゲームの #top が中央寄せ・transform のことがあるので、‹ と ≡ を body に出して左上・右上に固定する（手本の置き方）
 const lb2=top.querySelector('#lob'),mq=matchMedia('(orientation:landscape) and (max-height:500px)');
 const place=()=>{const L=mq.matches;for(const b of [lb2,hm])if(b)b.classList.toggle('ent-fx',L);if(L){if(lb2)document.body.appendChild(lb2);document.body.appendChild(hm)}else{if(lb2)top.insertBefore(lb2,top.firstChild);top.appendChild(hm)}};
 place();if(mq.addEventListener)mq.addEventListener('change',place);else mq.addListener(place); // 古い Safari（13以前）は addListener だけ
 HUB.menu('成績',()=>{const r=document.getElementById('rank');if(r)r.click()});
}
try{localStorage.setItem('hub-last',location.pathname.split('/').pop()||'')}catch(e){}
const q=s=>d.querySelector(s),mk=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const nmr=q('.nmr'),skr=q('.skr'),lbcr=q('#lbcr'),home=q('#home'),solo=q('#solo'),tbs=q('#tbs');
if(!nmr||!skr||!lbcr||!home||!solo||!tbs)return; // 作りの違うページはそのまま
const skH=skr.previousElementSibling,onH=tbs.previousElementSibling.previousElementSibling,onP=tbs.previousElementSibling;
d.classList.add('ent');
// 闘地主は common.css を読まないので、見た目はここに持つ
document.head.appendChild(mk('style','',`dialog.ent{width:min(560px,94vw)}
.ent section{margin-top:6px}.ent h3{margin-top:12px}
.ent-lv{display:flex;justify-content:space-between;align-items:center;width:100%;margin-top:10px;background:#eef3f8;color:#14212c;box-shadow:none;border-radius:14px}
.ent-lv b{color:#1f5f9a}.ent-lv b::after{content:" ›";color:#6a7a8a}
.ent .btns#lbcr button{background:linear-gradient(#ffc24a,var(--acc));color:#3a1d00;min-height:52px;font-size:18px}
button.ent-go{width:100%;min-height:56px;font-size:19px;border-radius:16px;margin-top:10px}
.ent #lbcr:not([hidden])~.ent-go{background:#e8eff6;color:#1f5f9a;box-shadow:none;min-height:44px;font-size:16px;border-radius:14px}
.ent-me{margin-top:16px;border-top:1px solid #dde6ee;padding-top:8px}
.ent-me summary{font-weight:800;color:#1f5f9a;min-height:44px;display:flex;align-items:center;cursor:pointer}
#res button.ent-top{min-height:44px}
#top button.sm{min-height:44px;min-width:44px;border-radius:22px}
#top h1{display:none}#top #lob{margin-right:auto;font-size:26px;line-height:1;padding:0 14px}#top #lob.ent-wt{font-size:14px}#top #hm{font-size:22px;padding:0 12px}
#hmd{position:fixed;inset:calc(54px + env(safe-area-inset-top)) 8px auto auto;margin:0;min-width:220px;max-width:calc(100vw - 16px);padding:8px;border:0;border-radius:16px;background:#fff;color:#1a2a44;box-shadow:0 8px 28px #0007}
.ent-fx{position:fixed;top:calc(4px + env(safe-area-inset-top));z-index:30;min-width:44px;min-height:44px;padding:0 12px;border:0;border-radius:22px;background:#0b1c33d9;color:#fff;box-shadow:none;font-size:22px;font-weight:700;line-height:1}#lob.ent-fx{left:calc(6px + env(safe-area-inset-left));font-size:26px}#lob.ent-fx.ent-wt{font-size:14px}#hm.ent-fx{right:calc(6px + env(safe-area-inset-right))}
@media(orientation:landscape) and (max-height:500px){#hmd{top:calc(52px + env(safe-area-inset-top))}}
#hmd::backdrop{background:#0003}#hmd button{display:block;width:100%;margin:4px 0;min-height:44px;padding:0 16px;border:0;border-radius:12px;background:#eef2f7;color:#1a3a6a;box-shadow:none;font-size:16px;font-weight:700;text-align:left}#hmd button[hidden]{display:none}`));
// 1人で：ゲームの設定（名前とテーマの間にある h3＋.lvs）をそのまま移す
const one=mk('section','ent-1','<h3>1人で（CPU戦）</h3>');
for(let e=nmr.nextElementSibling;e&&e!==skH;){const n=e.nextElementSibling;one.appendChild(e);e=n}
const lv=mk('button','ent-lv');lv.type='button';
lv.onclick=()=>{const b=document.getElementById('lvb');if(b)b.click()};
one.appendChild(lv);
lbcr.querySelector('button').textContent='続ける'; // 12-16 指示役の決定：対局中は主「続ける」／副「最初から1人で対局」
solo.textContent='1人で対局';solo.className='go ent-go';
one.append(lbcr,solo); // lbcr が出ているとき（対局中）は「対局に戻る」が主、「1人で対局」は最初から
const on=mk('section','ent-on');onH.textContent='オンライン対戦';on.append(onH,onP,tbs);
const me=mk('details','ent-me','<summary>名前・テーマ</summary>');me.append(nmr,skH,skr);
home.textContent='‹ ほかのゲーム';
const rest=[...d.children].filter(e=>e.tagName!='H2'); // 残りは空になった .btns と版の表示だけ
d.append(one,on,me);
// 「‹ ほかのゲーム」「成績」「名前・テーマ」は板のいちばん上の1行（667の高さでもスクロールせずに押せる。戻るは左上が定番）
const head=mk('div','ent-head'),rk=q('#rank'),nb=mk('button','ent-hb','名前・テーマ');nb.type='button';
nb.onclick=()=>{me.open=!me.open;if(me.open)me.scrollIntoView({behavior:'smooth',block:'end'})};
home.className='ent-hb';if(rk){rk.className='ent-hb';rk.textContent='成績'}
head.append(home,...(rk?[rk]:[]),nb);d.insertBefore(head,d.firstChild);
for(const e of rest)if(!e.textContent.trim())e.remove();else d.appendChild(e);
// 強さの表示は上の列の「CPU：○○」と同じにする（開くたびに写す）
const sync=()=>{const b=document.getElementById('lvb');solo.textContent=lbcr.hidden?'1人で対局':'最初から1人で対局';lv.innerHTML=`CPU の強さ<b>${b?b.textContent.replace(/^CPU：/,''):''}</b>`;lv.hidden=!b};
new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']});document.addEventListener('close',sync,true);sync(); // 強さの板を閉じたら写し直す
// 麻雀は横向きを勧める（強制しない。12-16 台帳「縦でも最低限遊べる」）。縦のときだけ入口の板に1行
if(/^(riichi|sichuan)\.html$/.test(location.pathname.split('/').pop())){const p=mk('p','ent-rot','横向きにすると牌が大きくなります');one.insertBefore(p,one.children[1]);const mq=matchMedia('(orientation:portrait)'),f=()=>p.hidden=!mq.matches;if(mq.addEventListener)mq.addEventListener('change',f);else mq.addListener(f);f();
 document.head.appendChild(mk('style','','.ent-rot{margin:4px 0 0;padding:8px 10px;border-radius:10px;background:#fff6dc;color:#5a4200;font-size:14px}'))}
// ── オンラインの待ち合わせ（12-16 本人「自動で CPU と始めるな、人を待て、待つ間 CPU は選べてよい」）──
// 空席の卓を押したら、すぐ座らずに待つ画面。人数がそろうか、最初に来た人（主催）が「CPU を入れて始める」を押したら、
// 全員がゲームのもとの卓のボタンを押し直す（座る・配るはゲームの join のまま）。ゲームの中は触らない
// 置き場：w/<ゲーム>/<卓>/m/<uid>={nm,at}、w/<ゲーム>/<卓>/go=始めた時刻。ルールが無くて書けないときは、今までどおりすぐ座る
const G=(location.pathname.split('/').pop()||'').replace('.html','');
let W=null,pass=0; // W＝待っている卓 {t,n,ref,mr,me,at,host}
const nmOf=()=>{const v=(document.getElementById('nmi')||{}).value;return (v&&v.trim()||localStorage.getItem('ddz-nm')||'ゲスト').slice(0,8)};
const ld=()=>window.NET?Promise.resolve(NET):new Promise((ok,ng)=>{const s=document.createElement('script');s.src='net.js';s.onload=()=>ok(window.NET);s.onerror=ng;document.head.appendChild(s)});
const wv=mk('div','ent-wait');wv.hidden=true;on.insertBefore(wv,tbs);
const lob=document.getElementById('lob'),lobT=lob&&lob.textContent,lobS=t=>{if(lob){lob.textContent=t?'‹ '+t:lobT;lob.classList.toggle('ent-wt',!!t)}}; // 待つ間 1人で遊んでいるときは、上の「ロビー」に待ちの人数を出す（画面を覆わない）
const realJoin=t=>{const b=tbs.querySelector(`[data-t="${t}"]`);if(!b)return;pass=1;try{b.disabled=false;b.click()}finally{pass=0}};
function quit(){if(!W)return;const w=W;W=null;w.ref.off();w.mr.onDisconnect().cancel();w.mr.remove().catch(()=>{});wv.hidden=true;tbs.hidden=false;lobS()}
function draw(m){
 const ps=Object.entries(m||{}).filter(([,x])=>x&&x.at).sort((a,b)=>a[1].at-b[1].at),host=ps.length&&ps[0][0]==W.me,rest=Math.max(0,W.n-ps.length);
 W.host=host;
 wv.innerHTML=`<b>卓${W.t}で待っています</b><ul>${ps.map(([u,x],i)=>`<li>${x.nm.replace(/[<>&"]/g,'')}${i==0?'（主催）':''}${u==W.me?'（あなた）':''}</li>`).join('')}</ul>`+
  `<p>${rest?`あと${rest}人そろうと始まります。`:'そろいました。始めます…'}${host?'':'主催の方が CPU を入れて始めることもできます。'}</p>`;
 const row=mk('div','ent-wb');
 if(host&&rest){const b=mk('button','go','CPU を入れて始める');b.type='button';b.onclick=()=>W.ref.child('go').set(firebase.database.ServerValue.TIMESTAMP);row.appendChild(b)}
 const s=mk('button','','待つ間 CPU と1人で遊ぶ');s.type='button';s.onclick=()=>{(lbcr.hidden?solo:lbcr.querySelector('button')).click()}; // 1人の局が途中なら続ける（最初からにしない）
 const x=mk('button','','卓を出る');x.type='button';x.onclick=quit;
 row.append(s,x);wv.appendChild(row);
 lobS(`卓${W.t} ${ps.length}/${W.n}`);
 if(host&&!rest)W.ref.child('go').set(firebase.database.ServerValue.TIMESTAMP);
}
async function wait(t,n){
 quit();
 const N=await ld(),db=await N.fb(),me=N.uid(),ref=db.ref(`w/${G}/${t}`),mr=ref.child('m/'+me);
 await mr.set({nm:nmOf(),at:firebase.database.ServerValue.TIMESTAMP}); // ルールが無ければここで失敗して catch へ
 mr.onDisconnect().remove();
 const at=(await mr.child('at').once('value')).val();
 W={t,n,ref,mr,me,at};wv.hidden=false;tbs.hidden=true;
 ref.on('value',s=>{
  if(!W||W.ref!==ref)return;const v=s.val()||{};
  if(v.go&&v.go>=at){const host=W.host;quit();if(d.open)d.close();else N0(`卓${t}が始まります`);setTimeout(()=>realJoin(t),host?0:1500);return} // 主催が先に座って配る
  draw(v.m);
 });
}
tbs.addEventListener('click',e=>{
 const b=e.target.closest('[data-t]');if(!b||pass)return;
 if(!wOK||!b.dataset.n)return; // 人がいる卓・待ち合わせのルールが無い版は、今までどおりすぐ座る
 e.stopPropagation();e.preventDefault();
 wait(+b.dataset.t,+b.dataset.n).catch(()=>{quit();N0('この版では待ち合わせが使えないため、CPU と始めます');realJoin(+b.dataset.t)});
},true);
const N0=t=>{try{const e=mk('div','ent-bar',t);document.body.appendChild(e);setTimeout(()=>e.remove(),4000)}catch(x){}};
// 卓のボタンの「着席するとCPU◯人と開始」を、待ち合わせの言い方に直す（人数は data-n に残す）
const onP0=onP.textContent;
const relabel=()=>{const pt=wOK?onP0.split('空席')[0]+'空いている卓を押すと、人がそろうまで待ちます（主催は CPU を入れて始められます。待つ間は1人で遊べます）。対局中の卓に入ると、CPU の席と交代します。アプリを閉じると、その席は CPU に戻ります。':onP0;if(onP.textContent!=pt)onP.textContent=pt;for(const b of tbs.querySelectorAll('[data-t]')){const s=b.querySelector('span'),c=s&&s.textContent.match(/^空席（着席するとCPU(\d)人と開始）$/);if(c)b.dataset.n=+c[1]+1;if(wOK&&s&&b.dataset.n&&s.textContent.startsWith('空席')){const k=WN[b.dataset.t]||0,x=k?`空席・${k}人が待っています（押すと参加）`:`空席（押すと${b.dataset.n}人そろうまで待ちます）`;if(s.textContent!=x)s.textContent=x}}};
let WN={},wOK=0; // 卓ごとの待っている人数（ほかの人にも見せて、同じ卓に集まれるように）
new MutationObserver(relabel).observe(tbs,{childList:true,subtree:true});relabel();
ld().then(N=>N.fb()).then(db=>db.ref('w/'+G).on('value',x=>{const v=x.val()||{};wOK=1;WN={};for(const t in v){const m=v[t]&&v[t].m||{},g=v[t]&&v[t].go||0;WN[t]=Object.values(m).filter(y=>y&&y.at>g).length}relabel()},()=>{wOK=0;relabel()})).catch(()=>{});
// 待ったまま1人で遊ぶ：板を閉じたら上に知らせを出す。もう一度入口の板を開くと待つ画面に戻る
document.head.appendChild(mk('style','',`.ent-wait{background:#eef3f8;border-radius:14px;padding:12px 14px;margin-top:8px}
.ent-wait ul{margin:6px 0;padding-left:1.2em}.ent-wait p{margin:6px 0;font-size:14px}
.ent-wb{display:flex;flex-direction:column;gap:8px;margin-top:8px}.ent-wb button{width:100%;min-height:44px}
.ent-wb button:not(.go){background:#fff;color:#1f5f9a;box-shadow:none;border:1px solid #c9d6e2}
.ent-wt{background:#ffc24a!important;color:#3a1d00!important}
.ent-bar{position:fixed;left:50%;top:calc(52px + env(safe-area-inset-top));transform:translateX(-50%);z-index:50;background:rgba(20,30,45,.92);color:#fff;border-radius:20px;padding:8px 16px;font-size:14px;cursor:pointer;white-space:nowrap}`));
// ── 対局中の確かめ ──
const QT='この局をやめてトップへ戻りますか？（1人対局は途中から続けられます／オンラインは席を離れます）';
home.addEventListener('click',e=>{if(!lbcr.hidden&&!confirm(QT)){e.stopImmediatePropagation();e.preventDefault()}},true);
// 副「最初から1人で対局」：1人対局中はゲームの「最初から」（確かめの一言つきで配り直す）、オンライン中はゲームの 1人で対局（席を離れる）
solo.addEventListener('click',e=>{const r=document.getElementById('rst');if(lbcr.hidden||!r||r.hidden)return;e.stopImmediatePropagation();e.preventDefault();d.close();r.click()},true);
// ── 押しても何も起きないときの理由（各ゲームの tap の頭で HUB.why('相手の番です') のように呼ぶ）──
let whyT=0,whyE=null;
window.HUB=Object.assign(window.HUB||{},{why(t){if(!whyE){whyE=mk('div','ent-why');whyE.setAttribute('role','status');document.body.appendChild(whyE)}
 whyE.textContent=t;whyE.classList.add('on');clearTimeout(whyT);whyT=setTimeout(()=>whyE.classList.remove('on'),1400);return false}});
document.head.appendChild(mk('style','',`.ent-head{display:flex;gap:6px;margin:-4px 0 4px}.ent-head button{flex:1;min-height:44px;padding:0 6px;background:#eef3f8;color:#1f5f9a;box-shadow:none;border:0;border-radius:22px;font-size:14px;white-space:nowrap}
.ent-head button:first-child{flex:1.3}
.ent-why{position:fixed;left:50%;bottom:calc(30% + env(safe-area-inset-bottom));transform:translate(-50%,8px);opacity:0;pointer-events:none;z-index:60;background:rgba(20,30,45,.9);color:#fff;border-radius:18px;padding:8px 16px;font-size:15px;font-weight:700;transition:opacity .15s,transform .15s;white-space:nowrap}
.ent-why.on{opacity:1;transform:translate(-50%,0)}`));
// 結果の板：やめてトップへ
const res=document.getElementById('res');
// 手本（欢乐斗地主の結果）：下の列の左が副、右が主。ゲームの .btns の左端に副「やめる」を入れる
const addTop=()=>{const bs=res.querySelector('.btns');if(!res.hidden&&bs&&!res.querySelector('.ent-top')){const b=mk('button','ent-top','やめる');b.type='button';b.title='やめてトップへ';b.onclick=()=>{if(confirm(QT))location.href='./'};bs.insertBefore(b,bs.firstChild)}};
if(res){new MutationObserver(addTop).observe(res,{childList:true,attributes:true,attributeFilter:['hidden']});addTop()} // 読み直しで lobby.js より先に結果の板が出ている時も付ける
})();
