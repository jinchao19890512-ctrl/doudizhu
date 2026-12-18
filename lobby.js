setTimeout(()=>document.body.classList.add('hub-ready')); // 隠していた本体を出す（common.css の body:has(#dlb):not(.hub-ready)）。この下を読み終えた後に走るので板は作り直し済み。途中で例外が出ても必ず出る（点検役）
window.HUB=Object.assign(window.HUB||{},{hintOn(){try{return localStorage.getItem('hub-hint')!='0'}catch(e){return true}}}); // ヒント（💡）のオン/オフ。ゲームはオフなら手本どおりの形に（≡の「ヒント：オン／オフ」と同じ鍵）
// 全ゲーム共通の入口の板（案A）。各ゲームの #dlb を同じ並びに組み直すだけで、lobby()・join()・保存のキーはゲームのまま使う
// 並び：ゲーム名 → 1人で（ゲームの設定・CPU の強さ・主ボタン）→ オンライン（卓）→ 名前・テーマ（たたむ）→ ‹ ほかのゲーム
// 結果の板には「やめてトップへ」を足す。トップの「最近遊んだ」のため、開いたゲームを hub-last に残す
(()=>{
// ── 板の外（あいている所）を押したら閉じる（12-16 本人）。閉じてよいかはゲームの cancel に聞く（入口の板は対局前は閉じない）──
document.addEventListener('click',e=>{const g=e.target;if(!(g instanceof HTMLDialogElement)||!g.open)return;const r=g.getBoundingClientRect();
 if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return;
 if(g.dispatchEvent(new Event('cancel',{cancelable:true})))g.close()});
const d=document.getElementById('dlb');if(!d)return;
// ── オンラインの卓に座ってから最初の卓の状態が届くまで（0〜3秒）、前の1人対局の画面や CPU 名が見えていた（四川：指示役）。
//    人がそろった時と NET.join の呼び出しから「卓に着いています…」で覆い、中身のある状態が届く・座れない・席を失う・抜ける・8秒のどれかで外す ──
let jov=null,jtm=0,HOLD=null;const jOff=()=>{clearTimeout(jtm);if(jov){jov.remove();jov=null}},jOn=()=>{clearTimeout(jtm);jtm=setTimeout(jOff,8000);if(jov)return;jov=document.createElement('div');jov.className='hub-joining';jov.setAttribute('role','status');jov.innerHTML='<span>卓に着いています…</span>';document.body.appendChild(jov)};
// 名前の無い人は、タブごとに決まった「ゲストN」で卓と待ち合わせに出す（net.js の匿名の入りがタブごとなので、番号もタブごと）（各ゲームが自分の席の番号で付けると、タブごとに同じ人が違う番号に見えた：指示役）
const gstNm=()=>{let k='';try{k=sessionStorage.getItem('ddz-gn')||'';if(!/^[0-9]{3}$/.test(k))sessionStorage.setItem('ddz-gn',k=String(100+Math.floor(Math.random()*900)))}catch(e){k=k||'100'}return 'ゲスト'+k},nmFix=x=>(x=(x||'').trim())&&x!='あなた'&&x!='ゲスト'?x:gstNm();
if(window.NET&&NET.join&&!NET.stub&&!NET.join.__hub){const J=NET.join;NET.join=function(g,t,n,nm,h){h=h||{};jOn();
 // 待ち合わせでそろった卓は、待っていた人数が席に着くまで（最大5秒）空の卓の知らせ（null）をゲームに渡さない。先に座った人だけで配ると、まだ来ていない人の席の CPU が入札・打牌していた（闘地主担当）
 const H=HOLD&&HOLD.t==t&&Date.now()<HOLD.until?HOLD:null;HOLD=null;let pend=null,cnt=0,ht=0;const rel=()=>{clearTimeout(ht);if(pend){const p=pend;pend=null;h.state&&h.state(...p)}};
 const h2=Object.assign({},h,{seats:a=>{cnt=a.filter(Boolean).length;const r=h.seats&&h.seats(a);if(pend&&H&&cnt>=H.n)rel();return r},
  state:(x,f)=>{if(x)jOff();if(!x&&H&&cnt<H.n&&Date.now()<H.until){pend=[x,f];clearTimeout(ht);ht=setTimeout(rel,H.until-Date.now());return}pend=null;clearTimeout(ht);return h.state&&h.state(x,f)},lost:(...a)=>{jOff();return h.lost&&h.lost(...a)}});
 return J.call(this,g,t,n,nmFix(nm),h2).then(T=>{if(!T||T.me==null)jOff();if(T&&T.leave){const L=T.leave;T.leave=(...a)=>{jOff();return L.apply(T,a)}}return T},e=>{jOff();throw e})};NET.join.__hub=1}
// ── 上の列（手本：欢乐斗地主＝左上に退出1つ・右上の端に「更多」、雀魂＝右上に「設定」1つ）。左上「‹」で入口の板、右上「≡」1つ。
//    最初から・CPU の強さ・ルール・成績・音はメニューの中。ゲームのボタンはそのまま移すので、ゲーム側の処理は変わらない ──
const top=document.getElementById('top');
if(top){
 const lb=top.querySelector('#lob');if(lb){lb.textContent='‹';lb.setAttribute('aria-label','ロビー')}
 const hm=document.createElement('button');hm.className='sm';hm.id='hm';hm.type='button';hm.textContent='≡';hm.setAttribute('aria-label','メニュー');
 const md=document.createElement('dialog');md.id='hmd';
 for(const id of ['rst','lvb','rules']){const b=top.querySelector('#'+id);if(b)md.appendChild(b)}
 {const r=md.querySelector('#rst');if(r)r.textContent='最初から'} // 8ゲームで同じ言葉に（大富豪は「配り直す」だった。12-16 指示役）
 top.appendChild(hm);document.body.appendChild(md);
 hm.onclick=()=>md.open?md.close():md.showModal();
 md.addEventListener('click',e=>{if(e.target.closest('button'))setTimeout(()=>{if(md.open)md.close()},0)}); // 選んだら閉じる
 window.HUB=Object.assign(window.HUB||{},{menu(nm,fn){const b=document.createElement('button');b.type='button';b.className='sm';b.textContent=nm;b.onclick=()=>{const r=fn();if(typeof r=='string')b.textContent=r};md.appendChild(b);return b}});
 // 横画面は、ゲームの #top が中央寄せ・transform のことがあるので、‹ と ≡ を body に出して左上・右上に固定する（手本の置き方）
 const lb2=top.querySelector('#lob'),mq=matchMedia('(orientation:landscape) and (max-height:500px)');
 const place=()=>{const L=mq.matches;for(const b of [lb2,hm])if(b)b.classList.toggle('ent-fx',L);document.body.classList.toggle('ent-L',L);if(L){if(lb2)document.body.appendChild(lb2);document.body.appendChild(hm)}else{if(lb2)top.insertBefore(lb2,top.firstChild);top.appendChild(hm)}};
 place();if(mq.addEventListener)mq.addEventListener('change',place);else mq.addListener(place); // 古い Safari（13以前）は addListener だけ
 const mim=()=>{const dl=document.getElementById('dl');if(!dl)return;for(const x of dl.querySelectorAll('button,option'))if(/^[^（]+（CPU）$/.test(x.textContent.trim()))x.textContent=x.textContent.trim().replace(/（CPU）$/,'のまね')};
 {const dl=document.getElementById('dl');if(dl)new MutationObserver(mim).observe(dl,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})} // 人の打ち方をまねる CPU（mimic.js）。「きん（CPU）」では意味が分からない（本人 13:19）
 HUB.menu('成績',()=>{const r=document.getElementById('rank');if(r)r.click()});
 // ヒント（💡）のオン/オフ。8ゲーム共通、既定はオン。オフで💡を隠し、手本と同じ画面にする（本人 12-17「設定でオンとオフができるように、オフにすると参考画面と同じはず」）。麻雀の #auxb は💡そのものになったので一緒に隠す（日本麻雀・四川 12-17）
 // トランプ4つ（指示役 12-17）：手本に「提示」があるので、ヒントのボタンは class="ent-hint keep" で常に出す。オフで消すのは手本に無い手助け（おすすめを浮かせる・光らせる等）だけ：要素なら class="hub-extra"、動きなら HUB.hintOn() を見る。動きだけなら HUB.hintExtra=true で≡に「ヒント」を出す
 {const K='hub-hint',off=()=>{try{return localStorage.getItem(K)=='0'}catch(e){return false}},ap=()=>document.documentElement.classList.toggle('hub-nohint',off()),lb=()=>'ヒント：'+(off()?'オフ':'オン');
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:'.hub-nohint .ent-hint:not(.keep):not(#auxb),.hub-nohint .hub-extra{display:none!important}'}));ap();
  const hb=HUB.menu(lb(),()=>{try{localStorage.setItem(K,off()?'1':'0')}catch(e){}ap();return lb()}),upd=()=>{hb.textContent=lb();hb.hidden=!off()&&!HUB.hintExtra&&!document.querySelector('.ent-hint:not(.keep),.hub-extra')};upd();hm.addEventListener('click',upd)} // 💡の無いゲーム（マッコなど）では出さない。💡は局の途中で出ることもあるので、≡を開くたびに見る。オフの時は💡を作らないゲームもあるので、いつも出してオンに戻せるように（点検役・指示役）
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
.ent .btns#lbcr button{--c:var(--btn1,#ff9a1f);--c-t:color-mix(in srgb,var(--c) 55%,#fff);--c-m:color-mix(in srgb,var(--c) 82%,#fff);--c-b:color-mix(in srgb,var(--c) 86%,#000);--c-e:color-mix(in srgb,var(--c) 62%,#000);--c-s:color-mix(in srgb,var(--c) 70%,#000);border:0;border-radius:999px;background:var(--c);background:radial-gradient(24% 34% at 16% 26%,#ffffff6b,#fff0),linear-gradient(var(--c-t),var(--c-m) 28%,var(--c) 55%,var(--c-b));color:#fff;font-weight:800;letter-spacing:.04em;-webkit-text-stroke:.13em var(--c-s);paint-order:stroke fill;text-shadow:0 1px 0 #0004;box-shadow:inset 0 1px 0 #ffffff59,inset 0 -2px 0 var(--c-e),inset 0 0 0 1px #0000001f,0 2px 4px #0005;min-height:52px;font-size:18px} /* common.css の決めるボタンの部品の写し（闘地主は common.css を読まない） */
button.ent-go{width:100%;min-height:56px;font-size:19px;margin-top:10px}
.ent #lbcr:not([hidden])~.ent-go{background:#e8eff6;color:#1f5f9a;box-shadow:none;-webkit-text-stroke:0;text-shadow:none;border-color:transparent;min-height:44px;font-size:16px;border-radius:14px}
.ent-me{margin-top:16px;border-top:1px solid #dde6ee;padding-top:8px}
.ent-me summary{font-weight:800;color:#1f5f9a;min-height:44px;display:flex;align-items:center;cursor:pointer}
#res button.ent-top{min-height:44px}
button.ent-hint{width:48px;min-width:48px;height:48px;padding:0;border-radius:50%;font-size:22px;line-height:1;background:#fff;color:#16222c;border:0;box-shadow:0 2px 6px #0005}
.ent-big{position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:60;pointer-events:none;text-align:center;animation:entbig 1.2s ease-out both}.ent-big b{display:block;font-size:min(56px,12.5vw);line-height:1.1;color:#ffd34d;-webkit-text-stroke:2px #5a2a00;text-shadow:0 4px 10px #000a;white-space:nowrap}.ent-big small{display:block;font-size:16px;color:#fff;text-shadow:0 1px 4px #000}.ent-big small:empty{display:none}
@keyframes entbig{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}25%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
.ent-say{position:fixed;z-index:55;pointer-events:none;color:#ffd34d;font-weight:900;font-size:24px;line-height:1.1;-webkit-text-stroke:1.5px #5a2a00;paint-order:stroke fill;text-shadow:0 2px 4px #000a;white-space:nowrap;animation:entbig 1.2s ease-out both;transform:none} /* 席の横の金の飾り文字（手本 欢乐斗地主の「不出」「叫地主」、12-17 作り直し） */
.ent-say.keep{animation:entsay0 .2s ease-out both}@keyframes entsay0{from{opacity:0}}
.ent-say small{display:block;text-align:center;font-size:20px;color:#fff;-webkit-text-stroke:1px #000}.ent-say.lose{color:#cfd8dc;-webkit-text-stroke-color:#263238}
.ent-say.res{display:flex;align-items:center;justify-content:center;gap:8px;min-width:22vw;height:max(8vh,32px);padding:0 14px;box-sizing:border-box;font-size:14px;color:#fff;-webkit-text-stroke:0;background:linear-gradient(90deg,#00000000,#0000008c 18%,#0000008c 82%,#00000000)}.ent-say.res small{font-size:max(7vh,26px);line-height:1;font-weight:900;color:var(--win,#ffe066);-webkit-text-stroke:3px var(--win-s,#9a3c00);paint-order:stroke fill;text-shadow:0 2px 0 #0008}.ent-say.res.lose small{color:var(--lose,#ff9a5c);-webkit-text-stroke-color:var(--lose-s,#7a1c08)} /* 結果の1段目は ±点 が主役（手本 ポーカー：各席の上に大きな金の飾り文字の±、全員分。勝ち負けの字は小さく上に） */
.hub-left{position:fixed;z-index:54;pointer-events:none;animation:entsay0 .2s ease-out both}
@keyframes entsay{0%{opacity:0}15%{opacity:1}85%{opacity:1}100%{opacity:0}}.ent-say{animation-name:entsay}
.ent-ask{max-width:min(340px,calc(100vw - 32px));border:0;border-radius:18px;padding:18px 16px 14px;color:#16222c;background:#fff}.ent-ask::backdrop{background:#0008}.ent-ask p{margin:0 0 14px;font-size:16px;line-height:1.5}.ent-ask .btns{display:flex;gap:8px}.ent-ask .btns button{flex:1;min-height:48px}.ent-ask .btns .ent-yes{background:#f08c00!important;color:#fff!important;border:0!important}.ent-ask .btns .ent-no{background:#fff!important;color:#1f5f9a!important;border:1px solid #b9c9d8!important;box-shadow:none!important}
/* 結果の板の共通の型（12-16 夕 指示役）：左「やめる」（副）・右「次の局」（主）、その下の左に小さく「場を見る」。見ている間は左下に「結果に戻る」 */
body.ent-peek #res{display:none!important}#res{max-height:calc(100vh - 16px);max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));overflow-y:auto;box-sizing:border-box;overscroll-behavior:contain}#res summary{min-height:44px;padding:11px 0;box-sizing:border-box} /* 結果の板も高さを画面に収めて中を巻く（横でボタンが下にはみ出していた） */#res>.btns{flex-shrink:0;position:sticky;bottom:0;z-index:1;background:linear-gradient(#ffe9c200,#ffe9c2 12px);padding-top:6px}${/ddz\.html$/.test(location.pathname)?'#res:not(.hub-bd)>.btns{background:none}':''} /* inherit だと帯の中でグラデーションがやり直して継ぎ目が出た（マッコ担当）。闘地主の暗い板には帯を塗らない */ /* 巻かなくてもボタンが見える */#res button{min-height:44px!important}#res .btns{flex-wrap:wrap;row-gap:2px}#res .btns>.ent-top{order:1;flex:1 1 0}#res .btns>#rn{order:2;flex:2 1 0}
.bub:not(.ps){border-radius:16px 16px 16px 4px;box-shadow:inset 0 0 0 1.5px #0000001f;font-weight:700} /* 相手の言葉は吹き出しの形（左下の角だけ尖る・影なし）にして、白い丸のボタンと見分ける（指示役「ボタンに見えて押せない物を作らない」） */
#res.hub-bd{position:fixed;left:50%;top:50%;right:auto;bottom:auto;transform:translate(-50%,-50%);width:min(380px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:6px;background:linear-gradient(#fffaf0,#ffe9c2);color:#3a2408;text-align:center;border-radius:18px;padding:14px 16px;box-shadow:0 0 0 3px #ffd34d,0 14px 40px #000a,0 0 0 100vmax #0008} /* 共通の結果の板：クリーム地・金の縁・不透明、後ろは暗く。各ゲームは <div id="res" class="hub-bd"> にするだけ（指示役 12-17） */
.hub-joining{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#000a}.hub-joining span{background:#fff;color:#1d2b3a;font-weight:700;font-size:16px;padding:12px 20px;border-radius:999px}
#res.hub-bd[hidden]{display:none}#res.hub-bd .btns{background:none}#res.hub-bd .tot b,#res.hub-bd b.sc{color:#d9661f}#res.hub-bd .pt{background:#3a24081a;color:#3a2408}#res.hub-bd .sub,#res.hub-bd small{color:#6b5233;opacity:1}
#res .btns::after{content:'';order:3;flex-basis:100%;height:0}#res p:empty{display:none} /* 場を見る を .btns に移した後の空の行（マッコの p.rvl） */
#res .btns>#rv{position:static!important;order:4;flex:0 0 auto;margin-right:auto;min-height:44px;padding:0 16px;background:#fff;box-shadow:inset 0 0 0 2px #cfdbe8;border:0;border-radius:22px;color:#1f5f9a;font-size:14px;text-decoration:none} /* 場を見る：白い丸みのボタン（見直し役） */
.ent-back{position:fixed;left:50%;transform:translateX(-50%);top:calc(6px + env(safe-area-inset-top,0px));white-space:nowrap;z-index:30;min-height:44px;padding:0 16px;border-radius:22px;background:#0d2a44ee;color:#fff;border:1px solid #ffffff55;font-size:15px}
/* ── 共通部品（12-16 指示役「どの幅でも折り返す・縮む・はみ出さない」）。8ゲームの板（dialog）はこの決まりに従う ──
   板：画面の幅に収め、横にはみ出さない。押す所：44px 以上。選択の行：名前の行の下に、ボタンを折り返して並べる。
   点検は test/ui-check.mjs（375×667・390×844・667×375・844×390 で はみ出し・重なり・44px未満 が0件） */
dialog{max-width:calc(100vw - 16px);max-height:calc(100vh - 16px)!important;max-height:calc(100dvh - 16px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;box-sizing:border-box;overflow-x:hidden;overflow-y:auto!important;overscroll-behavior:contain} /* 高さも画面に収めて中を巻く（WebKit 390×844 で閉じるが切れていた） */
dialog button,dialog select,dialog summary{min-height:44px!important}dialog button{min-width:44px!important} /* 押す所の最小はゲーム側の指定より強い（共通の決まり） */
dialog :is(.lvrow,.lvr,.lr){display:flex;flex-wrap:wrap;align-items:center;gap:6px}
dialog :is(.lvrow,.lr)>b,dialog .lvr>span{flex:1 1 100%!important;width:auto!important}
dialog :is(.lvrow,.lr)>:is(.seg,.ncs,.lvs){flex:1 1 100%!important;display:flex;flex-wrap:wrap;gap:6px}
dialog :is(.lvrow>.seg,.lvrow>.ncs,.lr>.lvs,.lvr) button{flex:1 1 calc(25% - 6px);min-width:64px;padding:4px 6px;white-space:normal;overflow-wrap:anywhere;line-height:1.2} /* 長い名前（人まね）は折り返す */
dialog #lvr label{flex-wrap:wrap}dialog #lvr select{min-height:44px;max-width:100%}
dialog .rkg{flex-wrap:wrap!important;overflow:visible!important}
#rkd .mine .st{position:static!important;inset:auto!important;transform:none!important;width:auto!important;display:block!important} /* 成績の .st がポーカー・BJ の席の .st（absolute）を受けて板の外へ出ていた */
#lob.ent-fx,#hm.ent-fx{min-width:44px!important;min-height:44px!important}
/* 横画面：‹ ≡ を左右の細い列に置き、卓はその内側（8ゲーム共通。角の相手・点の札に重なっていた） */
body.ent-L #felt{padding-left:calc(56px + env(safe-area-inset-left,0px))!important;padding-right:calc(56px + env(safe-area-inset-right,0px))!important}
.ent-cards{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0 4px}.ent-card{min-width:0;min-height:64px;border-radius:14px;border:2px solid #cfdbe8;background:#f4f8fc;color:#1a3a6a;font-size:17px;box-shadow:none;padding:0}.ent-card b{font-weight:800}.ent-card.on{border-color:#f0a020;background:#fff4dc}
.ent-nx{margin:4px 0 0;font-size:13px;color:#b35a00;font-weight:700}.ent-sh{margin:12px 0 0;font-size:13px;color:#5a6b80;font-weight:700}.ent-cards{margin-top:6px}.ent-card{min-height:48px}.ent-card.on{box-shadow:inset 0 0 0 1px #f0a020}.ent-card.on b::before{content:'✓ '}
.ent-adv{margin:4px 0}.ent-adv>summary{min-height:44px;display:list-item;padding:11px 0 0;box-sizing:border-box;color:#1f5f9a;font-size:14px;cursor:pointer}
.ent-1>.ent-go{width:100%;min-height:56px;font-size:18px;margin-top:8px}#dlb .ent-1>.ent-go:not(.ent-sub){position:sticky;bottom:0;z-index:2} /* 設定が長いゲーム（日本麻雀の横）でも巻かずに押せる */.ent-1>.ent-go.ent-sub{min-height:48px;font-size:16px;background:#fff;color:#1f5f9a;box-shadow:inset 0 0 0 2px #cfdbe8;-webkit-text-stroke:0;text-shadow:none;border-color:transparent;}
#lbcr{margin:0 0 6px}#lbcr button{width:100%;min-height:56px;font-size:18px;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.2}#lbcr button small{font-size:12px;font-weight:600;opacity:.85}
button.ent-lv.ent-lv2{min-height:44px;font-size:14px;background:none;border:0;box-shadow:none;color:#1f5f9a;padding:0 4px;justify-content:space-between}
.ent-on[hidden]{display:none!important}.ent-on #tbs{display:none!important}.ent-me>summary{display:none}.ent-me{border-top:0;margin-top:0;padding-top:0}.ent-me[open]{margin-top:12px;border-top:1px solid #dde6ee;padding-top:8px}
@media(orientation:landscape) and (max-height:500px){#dlb[open]{display:grid;grid-template-columns:1fr 1fr;column-gap:18px;align-items:start;width:min(96vw,780px);max-width:none}#dlb[open]>*{grid-column:1/-1}#dlb[open]>.ent-1{grid-column:1}#dlb[open]>.ent-on{grid-column:2;grid-row:span 2}#dlb[open]>.ent-1{display:flex;flex-direction:column}#dlb[open]>.ent-1>*{order:2}#dlb[open]>.ent-1>:first-child,#dlb[open]>.ent-1>#lbcr{order:0}#dlb[open]>.ent-1>.ent-go{order:1;position:static!important;margin:0 0 8px}} /* 横：「1人で始める」は見出しのすぐ下（設定が長いゲームで下に貼り付けると、東風・半荘の札に重なっていた：見直し役の第一印象） */#dlb .ent-onb{background:#fff;color:#1f5f9a;box-shadow:inset 0 0 0 2px #cfdbe8;-webkit-text-stroke:0;text-shadow:none;border-color:transparent;} /* 主役は「1人で始める」1つ（オンラインは白の副） */.ent-on:has(.ent-wait:not([hidden])) .ent-onb{display:none}
#top button.sm{min-height:44px;min-width:44px;border-radius:22px}
#top h1{display:none}#top #lob{margin-right:auto;font-size:26px;line-height:1;padding:0 14px}#top #lob.ent-wt{font-size:14px}#top #hm{font-size:22px;padding:0 12px}
#hmd{position:fixed;inset:calc(54px + env(safe-area-inset-top)) 8px auto auto;margin:0;min-width:220px;max-width:calc(100vw - 16px);padding:8px;border:0;border-radius:16px;background:#fff;color:#1a2a44;box-shadow:0 8px 28px #0007}
.ent-fx{position:fixed;top:calc(4px + env(safe-area-inset-top));z-index:30;min-width:44px;min-height:44px;padding:0 12px;border:0;border-radius:22px;background:#0b1c33d9;color:#fff;box-shadow:none;font-size:22px;font-weight:700;line-height:1}#lob.ent-fx{left:calc(6px + env(safe-area-inset-left));font-size:26px}#lob.ent-fx.ent-wt{font-size:14px}#hm.ent-fx{right:calc(6px + env(safe-area-inset-right))}
@media(orientation:landscape) and (max-height:500px){#hmd{top:calc(52px + env(safe-area-inset-top))}}
#hmd{max-height:calc(100vh - 60px)!important;max-height:calc(100dvh - 60px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))!important;overflow-y:auto!important} /* ≡ の中は上から 52px に出るので、その分を引いて画面に収める（BJ は8項目） */
#hmd::backdrop{background:#0003}#hmd button{display:block;width:100%;margin:4px 0;min-height:44px;padding:0 16px;border:0;border-radius:12px;background:#eef2f7;color:#1a3a6a;box-shadow:none;font-size:16px;font-weight:700;text-align:left}#hmd button[hidden]{display:none}`));
// 1人で：ゲームの設定（名前とテーマの間にある h3＋.lvs）をそのまま移す
const one=mk('section','ent-1','<h3>1人で（CPU戦）</h3>');
for(let e=nmr.nextElementSibling;e&&e!==skH;){const n=e.nextElementSibling;one.appendChild(e);e=n}
const lv=mk('button','ent-lv');lv.type='button';
lv.onclick=()=>{const b=document.getElementById('lvb');if(b)b.click()};
one.appendChild(lv);
solo.textContent='1人で対局';solo.className='go ent-go';
// 手本（欢乐斗地主の場選び＝場のカードが横一列）：強さ4段をカードにし、押すとその強さで1人対局が始まる（強さ選び＋開始を1回に）
const LV=['初級','中級','上級','達人'],cards=mk('div','ent-cards');
const setLv=nm=>{const dl=document.getElementById('dl'),b=document.getElementById('lvb');if(!dl||!b)return;b.click(); // ゲームの強さの板を開いて、全部の席を同じ強さにする
 // 押すたびに板を作り直すゲームがあるので、毎回探し直す
 for(let i=0;;i++){const x=dl.querySelectorAll('select')[i];if(!x)break;const o=[...x.options].find(o=>o.text.trim().startsWith(nm));if(o&&x.value!=o.value){x.value=o.value;x.dispatchEvent(new Event('change',{bubbles:true}))}}
 for(let i=0;;i++){const x=[...dl.querySelectorAll('button')].filter(x=>x.textContent.trim().startsWith(nm))[i];if(!x)break;x.click()}
 if(dl.open)dl.close()};
// 強さは「選ぶだけ」（印が付くだけで始まらない）。始めるのは下の大きな「1人で始める」だけ（12-16 本人「普通のスマホの UI に」）
for(const nm of LV){const c=mk('button','ent-card',`<b>${nm}</b>`);c.type='button';c.dataset.elv=nm;c.setAttribute('aria-pressed','false');c.onclick=()=>{if(lbcr.hidden){nextLv='';setLv(nm)}else nextLv=nm;sync()};cards.appendChild(c)}
let nextLv=''; // 対局中に選んだ強さは「次に始める時」にだけ使う（今の局の CPU は変えない。ランキングが強さの段ごと。12-16 指示役）
lv.classList.add('ent-lv2');solo.hidden=false;
const more=mk('details','ent-adv','<summary>くわしい設定</summary>');more.append(lv);
const lvH=mk('h4','ent-sh','CPU の強さ'),nxt=mk('p','ent-nx','次の対局から');
one.append(lvH,cards,nxt,more,solo); // 「続ける」は「1人で」のすぐ下、ゲームの設定（人数・長さ）→ 強さのカードの順。カードを押すと始まるので、設定を先に選べるように（12-16 夕 指示役・点検役。昼の「カードを上」は取り消し） // lbcr が出ているとき（対局中）は「対局に戻る」が主、「1人で対局」は最初から
const on=mk('section','ent-on');onH.textContent='オンライン対戦';
// 手本（快速开始）：「オンラインで遊ぶ」1つ。待っている人がいる卓 → 空いている卓 → 途中で入れる卓の順に選ぶ。卓の番号は見せない（12-16 本人）
const onb=mk('button','go ent-go ent-onb','オンラインで遊ぶ');onb.type='button';
// 人数を選ぶゲーム（日本麻雀の [data-pn].sel）は、その人数の卓だけから選ぶ。卓の人数は空席なら data-n、座っていれば名前の数
const occ=b=>{const t=((b.querySelector('span')||{}).textContent||'').trim();return !!t&&!/^(空席|接続|この版)/.test(t)}; // 人が座って遊んでいる卓（BJ・ポーカーは空きがあれば途中から座れる。BJ は座っていても data-n を付ける）
const seatsOf=b=>+b.dataset.n||((b.querySelector('span')||b).textContent.split('・').length);
onb.onclick=()=>{const pe=document.querySelector('[data-pn].sel'),pn=pe?+pe.dataset.pn:0,bs=[...tbs.querySelectorAll('[data-t]')].filter(b=>!b.disabled&&(!pn||seatsOf(b)==pn)),wt=b=>WN[b.dataset.t]||0;
 const b=bs.filter(b=>b.dataset.n&&!occ(b)&&wt(b)).sort((x,y)=>wt(y)-wt(x))[0]||(/blackjack|poker/.test(location.pathname)&&bs.find(occ))||bs.find(b=>b.dataset.n)||bs[0]; // 待っている人の卓 → 人が遊んでいる途中で入れる卓（押せる＝空きがある）→ 空いている卓（指示役 12-17）
 if(!b)return HUB.why('いま入れる卓がありません。少し待ってからもう一度押してください');b.click()};
on.append(onH,onP,onb,tbs);
const me=mk('details','ent-me','<summary>名前・テーマ</summary>');me.append(nmr,skH,skr);
const rest=[...d.children].filter(e=>e.tagName!='H2'); // 残りは空になった .btns と版の表示だけ
d.append(one,on,me);
// 「‹ ほかのゲーム」「成績」「名前・テーマ」は板のいちばん上の1行（667の高さでもスクロールせずに押せる。戻るは左上が定番）
const head=mk('div','ent-head'),rk=q('#rank'),nb=mk('button','ent-mi','名前・テーマ'),ttl=d.querySelector('h2');nb.type='button';
const dots=mk('details','ent-dots','<summary aria-label="その他">⋯</summary><div></div>');
nb.onclick=()=>{dots.open=false;me.open=!me.open;if(me.open)me.scrollIntoView({behavior:'smooth',block:'end'})};
home.className='ent-hb';home.textContent='‹';home.setAttribute('aria-label','ほかのゲーム');if(rk){rk.className='ent-mi';rk.textContent='成績';rk.addEventListener('click',()=>dots.open=false)}
dots.lastChild.append(...(rk?[rk]:[]),nb);head.append(home,...(ttl?[ttl]:[]),dots);d.insertBefore(head,d.firstChild);
for(const e of rest)if(!e.textContent.trim()||/^版\s*\d+$/.test(e.textContent.trim()))e.remove();else d.appendChild(e); // 「版 45」は遊ぶ人に要らない（見直し役の第一印象）
d.insertBefore(lbcr,head.nextSibling); // 続きから：いちばん上。途中の対局があるときだけ（ゲームが lbcr を出し入れする）
// 強さの表示は上の列の「CPU：○○」と同じにする（開くたびに写す）
const sync=()=>{const b=document.getElementById('lvb');dots.open=false;const cur=b?b.textContent.replace(/^CPU：/,''):'';solo.textContent=lbcr.hidden?'1人で始める（CPU 戦）':'最初から1人で始める';solo.classList.toggle('ent-sub',!lbcr.hidden);lv.innerHTML=`席ごとに強さを選ぶ<b>${cur}</b>`;lv.hidden=!b;lvH.hidden=cards.hidden=!b;
 const lb=lbcr.querySelector('button');if(lb)lb.innerHTML=`続きから<small>${cur?'CPU：'+cur:''}</small>`;nxt.hidden=lbcr.hidden||!nextLv;const pick=nextLv||cur;for(const c of cards.children){const on=c.dataset.elv==pick;c.classList.toggle('on',on);c.setAttribute('aria-pressed',on)}};
new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']});document.addEventListener('close',sync,true);sync(); // 強さの板を閉じたら写し直す
// 麻雀は横向きを勧める（強制しない。12-16 台帳「縦でも最低限遊べる」）。縦のときだけ入口の板に1行
if(/^(riichi|sichuan)\.html$/.test(location.pathname.split('/').pop())&&!document.getElementById('rot')){ // ゲームが自分で「横向きに…」（#rot）を出すなら、入口の板では出さない（四川の縦で2回出ていた：見直し役の第一印象）
const p=mk('p','ent-rot','横向きにすると牌が大きくなります');one.insertBefore(p,one.children[1]);const mq=matchMedia('(orientation:portrait)'),f=()=>p.hidden=!mq.matches;if(mq.addEventListener)mq.addEventListener('change',f);else mq.addListener(f);f();
 document.head.appendChild(mk('style','','.ent-rot{margin:4px 0 0;padding:8px 10px;border-radius:10px;background:#fff6dc;color:#5a4200;font-size:14px}'))}
// ── オンラインの待ち合わせ（12-16 本人「自動で CPU と始めるな、人を待て、待つ間 CPU は選べてよい」）──
// 空席の卓を押したら、すぐ座らずに待つ画面。人数がそろうか、最初に来た人（主催）が「CPU を入れて始める」を押したら、
// 全員がゲームのもとの卓のボタンを押し直す（座る・配るはゲームの join のまま）。ゲームの中は触らない
// 置き場：w/<ゲーム>/<卓>/m/<uid>={nm,at}、w/<ゲーム>/<卓>/go=始めた時刻。ルールが無くて書けないときは、今までどおりすぐ座る
const G=(location.pathname.split('/').pop()||'').replace('.html','');
let W=null,pass=0,rj=null; // W＝待っている卓 {t,n,ref,mr,me,at,host}
const nmOf=()=>{const v=(document.getElementById('nmi')||{}).value;return nmFix(v&&v.trim()||localStorage.getItem('ddz-nm')).slice(0,8)};
const ld=()=>window.NET&&!NET.stub?Promise.resolve(NET):new Promise((ok,ng)=>{const s=document.createElement('script');s.src='net.js';s.onload=()=>ok(window.NET);s.onerror=ng;document.head.appendChild(s)});
const wv=mk('div','ent-wait');wv.hidden=true;on.insertBefore(wv,tbs);
const lob=document.getElementById('lob'),lobT=lob&&lob.textContent,lobS=t=>{if(lob){lob.textContent=t?'‹ '+t:lobT;lob.classList.toggle('ent-wt',!!t)}}; // 待つ間 1人で遊んでいるときは、上の「ロビー」に待ちの人数を出す（画面を覆わない）
const realJoin=t=>{const b=tbs.querySelector(`[data-t="${t}"]`);if(!b)return;pass=1;try{b.disabled=false;b.click()}finally{pass=0}if(b.disabled){rj=b;b.addEventListener('click',()=>{if(!b.isConnected){rj=null;realJoin(t)}},{once:true})}}; // ゲームが札の絵を読み終えるまで押しを遅らせて押し直す（daifugo・sichuan）。その押し直しを待ち合わせに回すと主催が待ちに戻り、待つ間に卓の一覧が描き直されると外れたボタンを押して座らなかった（4タブ同時の計測）
function quit(){if(!W)return;const w=W;W=null;w.ref.off();w.mr.onDisconnect().cancel();w.mr.remove().catch(()=>{});wv.hidden=true;tbs.hidden=false;lobS()}
function draw(m,g=0){
 const ps=Object.entries(m||{}).filter(([,x])=>x&&x.at&&x.at>g) /* 前の回で消し損ねた人を数えない（人数の数え方と同じ：点検役） */.sort((a,b)=>a[1].at-b[1].at),host=ps.length&&ps[0][0]==W.me,rest=Math.max(0,W.n-ps.length);
 W.host=host;W.k=ps.length;
 wv.innerHTML=`<b>人がそろうのを待っています</b><ul>${ps.map(([u,x],i)=>`<li>${x.nm.replace(/[<>&"]/g,'')}${i==0?'（主催）':''}${u==W.me?'（あなた）':''}</li>`).join('')}</ul>`+
  `<p>${rest?`あと${rest}人まで待てます。${host?'そろわなくても、今すぐ CPU を入れて始められます。':'主催の方は、そろう前に CPU を入れて始めることもできます。'}`:'そろいました。始めます…'}</p>`; // 8ゲームとも空いた席は CPU が埋める。「そろうと始まる」は、そろわないと始まらないと読めた（BJ 担当）
 const row=mk('div','ent-wb');
 if(host&&rest){const b=mk('button','go','今すぐ CPU と始める');b.type='button';b.onclick=()=>W.ref.child('go').set(firebase.database.ServerValue.TIMESTAMP);row.appendChild(b)}
 const s=mk('button','','待つ間 CPU と1人で遊ぶ');s.type='button';s.onclick=()=>{(lbcr.hidden?solo:lbcr.querySelector('button')).click()}; // 1人の局が途中なら続ける（最初からにしない）
 const x=mk('button','','卓を出る');x.type='button';x.onclick=quit;
 row.append(s,x);wv.appendChild(row);
 lobS(`待ち ${ps.length}/${W.n}`);
 if(host&&!rest)W.ref.child('go').set(firebase.database.ServerValue.TIMESTAMP);
}
async function wait(t,n){
 quit();rj=null; // 押し直しを待っていたボタンは忘れる（ゲームが押し直さずに終わったとき、残さない）
 const N=await ld(),db=await N.fb(),me=N.uid(),ref=db.ref(`w/${G}/${t}`),mr=ref.child('m/'+me);
 await mr.set({nm:nmOf(),at:firebase.database.ServerValue.TIMESTAMP}); // ルールが無ければここで失敗して catch へ
 mr.onDisconnect().remove();
 const at=(await mr.child('at').once('value')).val();
 W={t,n,ref,mr,me,at};wv.hidden=false;tbs.hidden=true;
 ref.on('value',s=>{
  if(!W||W.ref!==ref)return;const v=s.val()||{};
  if(v.go&&v.go>=at){const host=W.host;HOLD={t,n:W.k||1,until:Date.now()+5000};quit();if(d.open)d.close();else N0(`人がそろいました。始まります`);jOn();setTimeout(()=>realJoin(t),host?0:300);return} // 主催が先に座る（前の席に着く）。配るのは HOLD でみんなが座ってから
  draw(v.m,v.go||0);
 });
}
tbs.addEventListener('click',e=>{
 const b=e.target.closest('[data-t]');if(!b||pass)return;if(b===rj){rj=null;return}
 if(!wDone){e.stopPropagation();e.preventDefault();return HUB.why('準備中です。少し待ってからもう一度押してください')} // 待ち合わせが使えるか分かる前に押すと、待たずに CPU と始まっていた（hub-rank）
 if(!wOK||!b.dataset.n||occ(b))return; /* 人が遊んでいる卓は待たずにそのまま座る（BJ：待ち合わせになって座れなかった） */ // 人がいる卓・待ち合わせのルールが無い版は、今までどおりすぐ座る
 e.stopPropagation();e.preventDefault();
 wait(+b.dataset.t,+b.dataset.n).catch(()=>{quit();N0('この版では待ち合わせが使えないため、CPU と始めます');realJoin(+b.dataset.t)});
},true);
const N0=t=>{try{const e=mk('div','ent-bar',t);document.body.appendChild(e);setTimeout(()=>e.remove(),4000)}catch(x){}};
// 卓のボタンの「着席するとCPU◯人と開始」を、待ち合わせの言い方に直す（人数は data-n に残す）
const onP0=onP.textContent;
const relabel=()=>{on.hidden=!wDone; /* 押せない「準備中…」は見せず、使えると分かってから出す（見直し役の第一印象） */onb.disabled=!wDone;onb.textContent=wDone?'オンラインで遊ぶ':'オンラインの準備中…';const pt=wOK?'ほかの人と対戦（待つ間も1人で遊べます）':'ほかの人と対戦（空いた席は CPU）';if(onP.textContent!=pt)onP.textContent=pt;for(const b of tbs.querySelectorAll('[data-t]')){const s=b.querySelector('span'),c=s&&s.textContent.match(/^空席（着席するとCPU(\d)人と開始）$/);if(c)b.dataset.n=+c[1]+1;if(wOK&&s&&b.dataset.n&&s.textContent.startsWith('空席')){const k=WN[b.dataset.t]||0,x=k?`空席・${k}人が待っています（押すと参加）`:`空席（押すと${b.dataset.n}人そろうまで待ちます）`;if(s.textContent!=x)s.textContent=x}}};
let WN={},wOK=0,wDone=0;setTimeout(()=>{if(!wDone){wDone=1;relabel()}},8000); // wDone：使えるか分かった（つながらなければ8秒で、今までどおりすぐ座る） // 卓ごとの待っている人数（ほかの人にも見せて、同じ卓に集まれるように）
new MutationObserver(relabel).observe(tbs,{childList:true,subtree:true});relabel();
ld().then(N=>N.fb()).then(db=>db.ref('w/'+G).on('value',x=>{const v=x.val()||{};wOK=1;wDone=1;WN={};for(const t in v){const m=v[t]&&v[t].m||{},g=v[t]&&v[t].go||0;WN[t]=Object.values(m).filter(y=>y&&y.at>g).length}relabel()},()=>{wOK=0;wDone=1;relabel()})).catch(()=>{wDone=1;relabel()});
// 待ったまま1人で遊ぶ：板を閉じたら上に知らせを出す。もう一度入口の板を開くと待つ画面に戻る
document.head.appendChild(mk('style','',`.ent-wait{background:#eef3f8;border-radius:14px;padding:12px 14px;margin-top:8px}
.ent-wait ul{margin:6px 0;padding-left:1.2em}.ent-wait p{margin:6px 0;font-size:14px}
.ent-wb{display:flex;flex-direction:column;gap:8px;margin-top:8px}.ent-wb button{width:100%;min-height:44px}
.ent-wb button:not(.go){background:#fff;color:#1f5f9a;box-shadow:none;border:1px solid #c9d6e2}
.ent-wt{background:#ffc24a!important;color:#3a1d00!important}
.ent-bar{position:fixed;left:50%;top:calc(52px + env(safe-area-inset-top));transform:translateX(-50%);z-index:50;background:rgba(20,30,45,.92);color:#fff;border-radius:20px;padding:8px 16px;font-size:14px;cursor:pointer;white-space:nowrap}`));
// ── 手札の並べ方（共通部品。闘地主の式）：重なりは min px 以上、足りなければ段を増やす。返り値 {rows, per（1段の枚数）, step（札の左端の間）}
// 使い方：const {rows,per,step}=HUB.handRows(枚数, 手札の幅, 札の幅); 各段 h.slice(i*per,(i+1)*per) を margin-left:(step-札の幅)px で重ねる
window.HUB=Object.assign(window.HUB||{},{handRows(n,W,cw,min=30){const maxPer=Math.max(1,Math.floor((W-cw-8)/min)+1),rows=Math.max(1,Math.ceil(n/maxPer)),per=Math.max(1,Math.ceil(n/rows));return{rows,per,step:Math.min(cw*.62,per>1?(W-cw-8)/(per-1):cw)}}});
console.assert(HUB.handRows(13,355,71).rows==2&&HUB.handRows(5,355,71).rows==1,'handRows'); // 375幅の大富豪13枚は2段
// ── 大きな文字（役・特別な出来事。マッコの形：真ん中に56px・1.2秒・続く時は順に）と席の吹き出し（パス・チェック・ポン）
// 使い方：HUB.big('爆弾','2倍') ／ 札の動きの後なら HUB.big('猪鹿蝶','',600)（600ms 待ってから）。HUB.say(席の要素,'パス')
{let bq=Promise.resolve();const sy=new Map(),sayTop=(r,h)=>r.top-h-6>=4?r.top-h-6:r.bottom+6; /* 席の上に入らなければ席の下へ（大富豪の横 844×390：上の席の顔が top 15 で、字が 4 に張り付き顔に重なった） */window.HUB=Object.assign(window.HUB||{},{
 big(t,sub='',wait=0){bq=bq.then(()=>new Promise(ok=>setTimeout(()=>{const e=mk('div','ent-big','<b></b><small></small>');e.firstChild.textContent=t;e.lastChild.textContent=sub;document.body.appendChild(e);setTimeout(()=>{e.remove();ok()},1200)},wait)));return bq},
 say(el,t,ms=1200){if(!el)return;const o=sy.get(el);if(o)o.remove();sy.delete(el);if(!t)return; // ms=0 で次に呼ぶまで残す（手本の「不出」は次の番まで残る）。HUB.say(席,'') で消す
  const r=el.getBoundingClientRect(),e=mk('div','ent-say'+(ms?'':' keep'));e.textContent=t;document.body.appendChild(e);sy.set(el,e);
  e.style.left=Math.max(4,Math.min(innerWidth-e.offsetWidth-4,r.left+r.width/2-e.offsetWidth/2))+'px';e.style.top=sayTop(r,e.offsetHeight)+'px';if(ms)setTimeout(()=>{e.remove();if(sy.get(el)==e)sy.delete(el)},ms);return e},
 // 結果は全画面（トランプ4つ共通、大富豪担当の下書き・手本の「胜利」の画面）：暗くして、勝ちは王冠、帯に題、点と合計、順位を1行ずつ、ボタンは「次へ」1つ。理由の1行（本人の要望）と「場を見る」は渡した時だけ
 // 使い方：HUB.result({win:true,title:'大富豪',sub:'+6点　合計 14点',rows:[['1位 大富豪','あなた','+6',1],['2位 富豪','ミキ','+4',0,残り札の要素（無ければ省く）]],why:'8切りで流して…',next:()=>次の局(),look:true})。戻り値の close() で消す
 result(o){document.querySelectorAll('.hub-res,.hub-res-back').forEach(x=>x.remove()); // 「場を見る」の後に外から close・作り直しても「結果に戻る」を残さない（点検役）
 const e=mk('div','hub-res'+(o.win===false?' lose':''),'<div class="in" role="dialog" aria-modal="true">'+(o.win?'<i class="cr"></i>':'')+'<b class="bd"></b><p class="sb"></p><table></table><p class="wy"></p><button type="button" class="go"></button></div>'),z=e.firstChild,f=(k,v)=>{const x=z.querySelector(k);if(v)x.textContent=v;else x.remove()};
  f('.bd',o.title);f('.sb',o.sub);f('.wy',o.why);const T=z.querySelector('table');for(const r of o.rows||[]){const tr=T.insertRow();if(r[3])tr.className='me';for(const c of r.slice(0,3))tr.insertCell().textContent=c;if(r[4]){const td=tr.insertCell();td.className='cd';td.appendChild(r[4].cloneNode(true))}if(r[5]){const i=mk('i','fc');i.style.backgroundImage=`url(faces/${r[5]}.svg)`;tr.cells[1].prepend(i)}} /* 6つ目に顔の class（'c2'）：名前の前に小さな人物、横の hub-tr では自分の人物を左に大きく（手本の結果2段目） */const meF=(o.rows||[]).find(r=>r[3]&&r[5]);if(meF){e.classList.add('full');const f=mk('i','big');f.style.backgroundImage=`url(faces/${meF[5]}.svg)`;e.prepend(f)} /* 5つ目に残り札の要素（写して出す） */if(!T.rows.length)T.remove();
  const close=()=>{e.remove();document.querySelectorAll('.hub-res-back').forEach(x=>x.remove())},g=z.querySelector('.go');g.textContent=o.nextLabel||'次へ';g.onclick=()=>{close();o.next&&o.next()};
  if(o.look){const l=mk('button','lk','場を見る');l.type='button';z.appendChild(l);const back=mk('button','hub-res-back','結果に戻る');back.type='button';l.onclick=()=>{e.hidden=true;document.body.appendChild(back)};back.onclick=()=>{back.remove();e.hidden=false;g.focus()}}
  document.body.appendChild(e);for(const x of e.querySelectorAll('td.cd>*')){const h=x.offsetHeight,k=h>34?34/h:1,td=x.parentNode,wd=x.offsetWidth,b=document.createElement('div');b.style.cssText='overflow:hidden;width:'+Math.ceil(wd*k)+'px;height:'+Math.ceil(h*k)+'px';x.style.cssText+=';width:'+wd+'px;transform:scale('+k+');transform-origin:0 0';td.appendChild(b);b.appendChild(x)} /* transform は場所を縮めないので、縮めた大きさの箱に入れる */ /* 残り札は高さ34pxに縮める（ゲームごとに札の大きさが違う） */g.focus();return{close,el:e}},
 // 下の帯「倍 N」：HUB.rate(12)（右下の角）／HUB.rate(12, 下の帯の要素)（帯の中。縦は右下の角が手札にかかるので帯の中に置く）。変わった時だけ跳ねる。HUB.rate(null) で消す
 rate(n,box){let e=document.querySelector('.hub-rate');if(n==null){if(e)e.remove();return}if(!e)e=mk('div','hub-rate','倍<b></b>');if(box){if(e.parentNode!=box)box.appendChild(e);e.classList.add('in')}else if(!e.parentNode)document.body.appendChild(e);const b=e.querySelector('b');if(b.textContent!=String(n)){b.textContent=n;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')}},
 // 結果の1段目（手本は2段：卓は明るいまま各席の脇に金の字の勝ち負けと±点、残り札を表に数秒 → HUB.result）。指示役 12-17
 // 使い方：await HUB.tableResult([{el:席の要素,win:true,delta:'+6',word:false（勝ち負けの字を出さず±だけ。ポーカーの毎ハンド）,cards:残り札の要素（写して出すので卓の上の物を渡してよい。無ければ省く）},…],2500); HUB.result({…})
 tableResult(L,ms=2500){const made=[];for(const o of L){if(!o.el)continue;const w=HUB.say(o.el,o.win?'勝ち':'負け',0);if(!w)continue;w.classList.add(o.win?'win':'lose');
   if(o.delta!=null&&o.delta!==''){w.classList.add('res');if(o.word===false)w.firstChild.remove();const d=mk('small');d.textContent=o.delta;w.appendChild(d);const r=o.el.getBoundingClientRect();w.style.top=sayTop(r,w.offsetHeight)+'px';w.style.left=Math.max(4,Math.min(innerWidth-w.offsetWidth-4,r.left+r.width/2-w.offsetWidth/2))+'px'} /* ±で広くなった分も、画面の中へ置き直す */ // ±点を足して高くなった分、上へ置き直す（顔に重なった）
   if(o.cards){const c=mk('div','hub-left');c.appendChild(o.cards.cloneNode(true));document.body.appendChild(c);const r=o.el.getBoundingClientRect();c.style.left=Math.max(4,Math.min(innerWidth-c.offsetWidth-4,r.left+r.width/2-c.offsetWidth/2))+'px';c.style.top=Math.min(innerHeight-c.offsetHeight-4,Math.max(r.bottom,w.getBoundingClientRect().bottom)+4)+'px' /* 字が席の下に出た時は、その下へ */;made.push(c)}}
  return new Promise(ok=>setTimeout(()=>{for(const o of L)HUB.say(o.el,'');made.forEach(c=>c.remove());ok()},ms))}})}
// 最初の3回だけボタンの意味を1行（HUB.why で）。使い方：HUB.tip('ddz-pass','パス：この回は出さずに次の人へ')
window.HUB=Object.assign(window.HUB||{},{tip(k,t){try{const n=+localStorage['tip-'+k]||0;if(n>=3)return;localStorage['tip-'+k]=n+1}catch(e){}HUB.why(t,3500)}}); // 説明の1行は読み切れるよう3.5秒（日本麻雀の担当）
// ヒント（トランプ4つ共通の形）：ボタンは class="ent-hint"（💡の丸）。押したら札を選び、理由を1行 HUB.hint('8のペア：場の7より強く、残りの札が少ない')
window.HUB=Object.assign(window.HUB||{},{hint(t){setTimeout(()=>{ // 同じ文がもう画面の文の行に出ていれば、帯は出さない（2か所に同じヒント：ポーカーのボタンの下・大富豪の文の行）
 if(![...document.querySelectorAll('body *')].some(e=>!e.closest('.ent-why')&&[...e.childNodes].some(c=>c.nodeType==3&&c.data.includes(t))&&e.checkVisibility&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})))HUB.why('💡 '+t)},50)}});
// ── 確かめの板（共通部品）。confirm() はアプリの中では出ずに自動でいいえになるので、ページの中の板で聞く（12-16 指示役）
// 使い方：HUB.ask('文', 'はい の言葉', 'いいえ の言葉').then(ok=>{if(ok)…})。HUB._yes が真の間は聞かずに はい（二重の確かめを出さない）
window.HUB=Object.assign(window.HUB||{},{ask(t,y='はい',n='戻る'){if(HUB._yes)return Promise.resolve(true);if(/トップへ/.test(y)){y='やめてトップへ';if(n=='続ける')n='このまま続ける'} /* やめてトップへの確かめは8ゲームで同じ言葉に（四川・マッコは「トップへ／続ける」だった：見直し役） */return new Promise(ok=>{
 const d=mk('dialog','ent-ask','<p></p><div class="btns"><button type="button" class="ent-no"></button><button type="button" class="go ent-yes"></button></div>');
 d.querySelector('p').textContent=t;const by=d.querySelector('.ent-yes'),bn=d.querySelector('.ent-no');by.textContent=y;bn.textContent=n;
 const done=v=>{if(d.open)d.close();d.remove();ok(v)};by.onclick=()=>done(true);bn.onclick=()=>done(false);
 d.addEventListener('cancel',e=>{e.preventDefault();done(false)});document.body.appendChild(d);d.showModal()})}});
// ── 対局中の確かめ ──
const QT='この局をやめてトップへ戻りますか？（1人対局は途中から続けられます／オンラインは席を離れます）';
// やめる時にゲームの結果を見せる（指示役 12-17「HUB.result はやめる時・成績を開いた時だけ」、ポーカー担当）：HUB.onLeave(go=>HUB.result({…,next:go}))。go() で今までどおり確かめてトップへ
const leave=()=>{const go=()=>HUB.ask(QT,'やめてトップへ','このまま続ける').then(ok=>{if(ok)location.href='./'});if(HUB._leave){document.querySelectorAll('dialog[open]').forEach(d=>d.close());HUB._leave(go)}else go()};HUB.onLeave=fn=>{HUB._leave=fn};HUB.leave=leave; /* 麻雀の結果の板（mahjong-res.js）の「やめる」から呼ぶ */ // 開いた板（showModal）は z-index より上に出るので、先に閉じて結果を見せる
home.addEventListener('click',e=>{if(!lbcr.hidden&&!HUB._yes){e.stopImmediatePropagation();e.preventDefault();leave()}},true);
// 副「最初から1人で対局」：1人対局中はゲームの「最初から」（確かめの一言つきで配り直す）、オンライン中はゲームの 1人で対局（席を離れる）
solo.addEventListener('click',e=>{const r=document.getElementById('rst');
  if(lbcr.hidden||!r||r.hidden){if(nextLv){setLv(nextLv);nextLv=''}return} // 局が終わってから始める時も、選んであった強さで
  e.stopImmediatePropagation();e.preventDefault(); // 対局中：ゲームの #solo・#rst の確かめは出さず、lobby.js の確かめ1枚だけにする
  const nm=nextLv; // いいえなら入口の板を閉じない（ゲームの確かめの「続ける」で局が止まったままになるのを防ぐ：闘地主の担当）
  const q=r.dataset.ask; // ゲームが #rst に data-ask（そのゲームの確かめの文。例：点数も0に戻す）を付けていれば、それを使う
  HUB.ask(q?(nm?`強さ「${nm}」で：${q}`:q):nm?`今の対局をやめて、強さ「${nm}」で最初から配り直しますか？`:'今の対局をやめて、最初から配り直しますか？',nm?'配り直す（新しい強さで）':'配り直す','このまま続ける').then(ok=>{if(!ok){const lb=lbcr.querySelector('button');if(lb)lb.click();return} /* このまま続ける＝入口の板も閉じて対局に戻る（大富豪の担当） */if(nm){nextLv='';setLv(nm)}d.close();const c0=window.confirm;window.confirm=()=>true;HUB._yes=1;try{r.click()}finally{window.confirm=c0;HUB._yes=0}})},true);
// ── 押しても何も起きないときの理由（各ゲームの tap の頭で HUB.why('相手の番です') のように呼ぶ）──
let whyT=0,whyE=null;
// 説明の1行は、札・ボタン・文字に重ならない高さへ（上の列の下→元の 70% の所→上から順に。全部ふさがっていれば重なりが一番少ない所）。BJ の自分の札に重なっていた（BJ の担当）
const whyAt=()=>{const H=innerHeight,w=whyE.offsetWidth,h=whyE.offsetHeight,x=(innerWidth-w)/2; // 札・ボタン・文字の四角を集め、重なる面積が一番小さい高さ（0 なら上の列の下から先に見つかった所）
 const R=[...document.querySelectorAll('body *')].filter(e=>e!==whyE&&(e.matches('button,a,input,select,img,canvas,svg,.cd,.tl')||[...e.childNodes].some(c=>c.nodeType==3&&c.data.trim()))&&e.checkVisibility&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>e.getBoundingClientRect()).filter(b=>b.width*b.height>0&&b.right>x&&b.left<x+w);
 const hit=y=>R.reduce((n,b)=>n+Math.max(0,Math.min(b.right,x+w)-Math.max(b.left,x))*Math.max(0,Math.min(b.bottom,y+h)-Math.max(b.top,y)),0);
 const ys=[56,Math.round(H*.7-h)];for(let y=56;y<=H-h-8;y+=8)ys.push(y);let b=ys[0],bn=1/0;for(const y of ys){const n=hit(y);if(n<bn){bn=n;b=y;if(!n)break}}
 whyE.style.top=b+'px';whyE.style.bottom='auto'};
window.HUB=Object.assign(window.HUB||{},{why(t,ms=1400){if(!whyE){whyE=mk('div','ent-why');whyE.setAttribute('role','status');document.body.appendChild(whyE)}
 whyE.textContent=t;whyAt();whyE.classList.add('on');clearTimeout(whyT);whyT=setTimeout(()=>{whyE.classList.remove('on');whyT=setTimeout(()=>whyE.textContent='',200)},ms);return false}});
document.head.appendChild(mk('style','',`.ent-head{display:flex;align-items:center;gap:4px;margin:-6px -4px 6px}.ent-head>h2{flex:1;margin:0;text-align:center;font-size:20px;min-width:0}
.ent-head>.ent-hb{flex:none;width:44px;min-width:44px;min-height:44px;padding:0;background:none;color:#1f5f9a;box-shadow:none;border:0;border-radius:22px;font-size:28px;line-height:1}
.ent-dots{position:relative;flex:none}.ent-dots>summary{list-style:none;width:44px;height:44px;display:grid;place-items:center;font-size:24px;color:#1f5f9a;cursor:pointer;border-radius:22px}.ent-dots>summary::-webkit-details-marker{display:none}
.ent-dots>div{position:absolute;right:0;top:46px;z-index:5;min-width:160px;background:#fff;border-radius:12px;box-shadow:0 6px 20px #0004;padding:6px}.ent-dots .ent-mi{display:block;width:100%;min-height:44px;margin:0;padding:0 12px;background:none;border:0;box-shadow:none;color:#1a3a6a;font-size:15px;text-align:left;border-radius:8px}
.ent-why{position:fixed;left:50%;bottom:calc(30% + env(safe-area-inset-bottom));transform:translate(-50%,8px);opacity:0;pointer-events:none;z-index:60;background:rgba(20,30,45,.9);color:#fff;border-radius:18px;padding:8px 16px;font-size:15px;font-weight:700;transition:opacity .15s,transform .15s;white-space:normal;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;text-align:center}@media (max-height:500px){.ent-why{bottom:auto;top:calc(56px + env(safe-area-inset-top))}}
.ent-why.on{opacity:1;transform:translate(-50%,0)}`));
// 結果の板：やめてトップへ
const res=document.getElementById('res');
// 手本（欢乐斗地主の結果）：下の列の左が副、右が主。ゲームの .btns の左端に副「やめる」を入れる
const addTop=()=>{const bs=res.querySelector('.btns'),rv=res.querySelector('#rv');if(bs&&!res.hidden){const pb=getComputedStyle(res).paddingBottom;bs.style.bottom='-'+pb;bs.style.marginBottom='-'+pb;bs.style.paddingBottom=pb} // 下に貼りつけたボタンの下から、板の下の余白のぶん中身が透けないように（日本麻雀の担当）
if(bs&&rv&&rv.parentElement!==bs)bs.appendChild(rv); // 場を見る が .btns の外（マッコは上の行）でも、下の左に小さく並べる
if(!res.hidden&&bs&&!res.querySelector('.ent-top')){const b=mk('button','ent-top','やめる');b.type='button';b.title='やめてトップへ';b.onclick=leave;bs.insertBefore(b,bs.firstChild)}};
// 「場を見る」は lobby.js が受け持つ（ゲームの状態は { } の中で触れないので、板を class で隠すだけ。ゲームは結果の画面のまま）
if(res){const back=mk('button','ent-back','結果に戻る');back.type='button';back.hidden=true;document.body.appendChild(back);
 const place=()=>{const W=innerWidth,H=innerHeight,w=back.offsetWidth,h=back.offsetHeight,m=8; // 場を見る中に押す物・札に重ならない所へ置く（ゲームごとに空いている所が違う）
  const at=[[W/2-w/2,m],[W/2-w/2,56],[W-w-m,H/2-h/2],[m,H/2-h/2],[W-w-m,H-h-m],[m,H-h-m],[W/2-w/2,H/2-h/2]];
  const busy=(x,y)=>[[x+2,y+2],[x+w-2,y+2],[x+2,y+h-2],[x+w-2,y+h-2],[x+w/2,y+h/2]].some(([px,py])=>document.elementsFromPoint(px,py).some(e=>e!==back&&!back.contains(e)&&(e.matches('button,a,input,select,img,canvas,svg,.cd,.tl')||[...e.childNodes].some(n=>n.nodeType==3&&n.data.trim()))));
  back.style.transform='none';const p=at.find(([x,y])=>!busy(x,y))||at[0];back.style.left=p[0]+'px';back.style.top=p[1]<H/3?`calc(${p[1]}px + env(safe-area-inset-top,0px))`:p[1]>H*2/3?`calc(${p[1]}px - env(safe-area-inset-bottom,0px))`:p[1]+'px'};
 const peek=on=>{if(!on&&!back.hidden)res.style.animation='none'; /* 場を見る から戻った時は、板の出る動きをやり直さない（闘地主は1.8秒見えなかった） */document.body.classList.toggle('ent-peek',on);back.hidden=!on;if(on)requestAnimationFrame(place)};
 addEventListener('resize',()=>{if(!back.hidden)place()});
 document.addEventListener('click',e=>{if(e.target.closest('#res #rv')||(e.target===res&&res.querySelector('#rv'))){e.stopImmediatePropagation();e.preventDefault();peek(true)}},true);
 back.onclick=()=>peek(false);
 new MutationObserver(ms=>{if(res.hidden||ms.some(m=>m.type=='childList'&&m.target===res)){peek(false);res.style.animation=''}}).observe(res,{childList:true,attributes:true,attributeFilter:['hidden']})} // 次の局で板が消えた・中身が次の結果に替わったら元に
if(res){new MutationObserver(addTop).observe(res,{childList:true,attributes:true,attributeFilter:['hidden']});addTop()} // 読み直しで lobby.js より先に結果の板が出ている時も付ける
// ── トランプ4つ共通（本人 20時「手本と見た目が違う所は全部直す」）：①勝ち負けの大きな絵 ②札を配る動き ③横の ‹・≡ を手本の角に
// 使い方：HUB.win('農民の勝ち',true) ／ HUB.win('地主の負け',false)（真ん中 x35〜65% y48〜60% に1.8秒、手本の「农民胜利」の大字。HUB.big と同じ順番待ち）
// 使い方：await HUB.deal([席0の要素,席1の要素,席2の要素],{n:17,from:山の要素})（山から各席へ裏の札が順に飛ぶ。from が無ければ画面の真ん中。動きを減らす設定なら飛ばさない）
document.head.appendChild(Object.assign(document.createElement('style'),{textContent:`
.hub-win{position:fixed;left:50%;top:54%;z-index:61;pointer-events:none;width:min(30vw,420px);height:max(12vh,44px);display:grid;place-items:center;transform:translate(-50%,-50%);animation:hubwin 1.8s ease-out both}@media (orientation:portrait){body .hub-win{width:min(92vw,460px);height:max(7vh,48px)}body .hub-win b{font-size:min(9.5vw,44px)}} /* 縦 375 で 38vw＝142px の細い箱に潰れた（指示役 12-18） */
.hub-win::before{content:"";position:absolute;inset:-120% -15%;background:repeating-conic-gradient(from 0deg,#ffe9a066 0 6deg,#ffe9a000 6deg 18deg);-webkit-mask:radial-gradient(closest-side,#000 30%,#0000 100%);mask:radial-gradient(closest-side,#000 30%,#0000 100%);animation:hubrays 1.8s linear both}
.hub-win i{position:absolute;inset:0;background:linear-gradient(color-mix(in srgb,var(--rb,#c8321e) 80%,#fff),var(--rb,#c8321e));clip-path:polygon(0 0,100% 0,94% 50%,100% 100%,0 100%,6% 50%);box-shadow:inset 0 3px 0 #fff6}
.hub-win b{position:relative;font-size:min(9vh,4.6vw,56px);font-weight:900;letter-spacing:.06em;white-space:nowrap;color:var(--win,#ffe066);-webkit-text-stroke:3px var(--win-s,#9a3c00);paint-order:stroke fill;text-shadow:0 3px 0 #0008,0 0 18px color-mix(in srgb,var(--win,#ffe066) 60%,transparent)}
.hub-win.lose::before{display:none}.hub-win.lose i{background:linear-gradient(color-mix(in srgb,var(--rb-l,#45586b) 80%,#fff),var(--rb-l,#45586b))}.hub-win.lose b{color:var(--lose,#ff9a5c);-webkit-text-stroke-color:var(--lose-s,#7a1c08)}
@keyframes hubwin{0%{opacity:0;transform:translate(-50%,-50%) scale(.4)}12%{opacity:1;transform:translate(-50%,-50%) scale(1.12)}20%{transform:translate(-50%,-50%) scale(1)}85%{opacity:1}100%{opacity:0}}
@keyframes hubrays{to{rotate:40deg}}
body:has(.hub-win) :is(#bs,.hub-acts){visibility:hidden} /* 勝ち負けの帯の間はボタンの列を隠す（帯の後ろに残って押せそうに見えた：指示役） */
.hub-res i.fc{display:inline-block;width:28px;height:28px;margin-right:6px;vertical-align:middle;border-radius:50%;background:#fff6 50% 100%/cover no-repeat}.hub-res i.big{display:none}
.hub-res td.cd>div{display:flex;max-width:min(30vw,240px)}.hub-res td.cd>div>*{flex:0 1 auto;min-width:0} /* 残り札の列は板からはみ出さず、重ねて縮める（縦 375 で板の左右に出た、指示役 12-18） */@media (orientation:landscape){body.hub-tr .hub-res.full{background:radial-gradient(120% 70% at 50% 125%,var(--felt,#2a74b4) 0 60%,var(--rim,#b07a3a) 60% 63%,#0000 63%),linear-gradient(color-mix(in srgb,var(--bg,#0b2238) 55%,var(--hl,#9cd0ff)),color-mix(in srgb,var(--bg,#0b2238) 80%,#fff) 60%);justify-items:end;align-items:end;padding:0 3vw 3vh 0}body.hub-tr .hub-res.full .cr{display:none}body.hub-tr .hub-res.full .in{position:relative;overflow:visible}body.hub-tr .hub-res.full .bd{position:absolute;left:0;right:0;bottom:calc(100% + 1vh);font-size:min(16vh,72px)}body.hub-tr .hub-res.full .sb{position:absolute;right:0;bottom:calc(100% + 18vh);padding:2px 12px;border-radius:8px;background:#000a;color:var(--win,#ffe066);font-size:max(4.5vh,16px)} /* 手本の結果2段目：卓と部屋の地、題の大字と自分の±は板の外の上 */body.hub-tr .hub-res.full i.big{display:block;position:fixed;left:2vw;bottom:0;width:38vw;height:92vh;background:50% 100%/contain no-repeat}body.hub-tr .hub-res.full .in{width:min(56vw,560px);max-height:calc(100vh - min(16vh,72px) - 6vh)}body.hub-tr .hub-res.full td{padding-top:1px;padding-bottom:1px}body.hub-tr .hub-res.full .bd{bottom:calc(100% + .5vh)}body.hub-tr .hub-res.full .sb{bottom:calc(100% + 2vh);right:-1vw;transform:translateY(-100%)} /* 闘地主（理由の行・残り札・場を見る）でも板が上へ伸びて題が切れないよう、板は下に寄せ、題は板のすぐ上・±はその右上（指示役 12-18、hub-ui 停止中のため闘地主の枝で直す） */body.hub-tr .hub-res.full td.cd>div{max-width:min(24vw,240px)} /* 残り札の列は板の右の縁で止め、重ねて縮める */}
.hub-win .f{position:absolute;left:50%;bottom:92%;width:max(8vh,30px);height:max(8vh,30px);margin-left:calc(max(8vh,30px)/-2);border-radius:50%;background:#fff 50% 100%/cover no-repeat;box-shadow:0 0 0 3px var(--win,#ffe066),0 2px 6px #0008;animation:hubwinf .5s .1s ease-out both}
@keyframes hubwinf{0%{opacity:0;translate:0 30%}100%{opacity:1;translate:0 0}}
.hub-cheer{position:fixed;left:14vw;top:58vh;z-index:58;pointer-events:none;font-size:max(10vh,30px);font-weight:900;font-style:italic;letter-spacing:.04em;color:#fff;-webkit-text-stroke:3px color-mix(in srgb,var(--bg,#0b2238) 60%,#000);paint-order:stroke fill;text-shadow:0 4px 0 #0007;rotate:-8deg;animation:hubcheer 2.5s ease-out both}
@keyframes hubcheer{0%{opacity:0;scale:1.6}12%{opacity:1;scale:1}85%{opacity:1}100%{opacity:0}}
.hub-fly.bk{position:fixed;z-index:59;pointer-events:none;width:min(5.5vw,9vh,44px);height:auto;aspect-ratio:5/7;margin:0} /* 裏の絵はスキンの .bk（common.css） */
@media (orientation:landscape){body.hub-tr .ent-fx,body.hub-tr #hm.ent-fx{top:calc(2px + env(safe-area-inset-top));background:#0b1c3380}}
`}));
// 使い方：HUB.icon(ボタンの要素)（横の hub-tr で ≡ の左に丸い印として並ぶ。呼んだ順に右から。縦は元の場所のまま）
{let wq=Promise.resolve();window.HUB=Object.assign(window.HUB||{},{
 icon(el){if(!el)return;const n=document.querySelectorAll('.hub-ic').length,ph=document.createComment('hub-ic'),mq=matchMedia('(orientation:landscape)');el.classList.add('hub-ic');el.style.setProperty('--i',n);el.before(ph);
  const mv=()=>{if(mq.matches&&document.body.classList.contains('hub-tr'))document.body.appendChild(el);else ph.after(el)};mq.addEventListener('change',mv);mv();return el}, /* 横は body へ（#top に transform があると fixed が効かない）、縦は元の場所へ戻す */
 win(t,win=true,ms=1800,faces=[]){wq=wq.then(()=>new Promise(ok=>{const e=mk('div','hub-win'+(win?'':' lose'),'<i></i><b></b>');e.lastChild.textContent=t;if(faces[0]){const f=mk('s','f');f.style.backgroundImage=`url(faces/${faces[0]}.svg)`;e.appendChild(f)} /* 勝った側の印（手本：帯の上の真ん中に小さな顔1つ x47-53 y40-48）。faces=['c3'] */e.style.animationDuration=ms+'ms';document.body.appendChild(e);setTimeout(()=>{e.remove();ok()},ms)}));return wq}, /* 消えるのも ms に合わせる（±の帯 2.5秒の間ずっと出す：BJ） */
 cheer(t,ms=2500){const e=mk('div','hub-cheer');e.textContent=t;e.style.animationDuration=ms+'ms';document.body.appendChild(e);setTimeout(()=>e.remove(),ms);return e}, // 結果1段目の飾り字（手本の「打完啦!」：左下に斜めの大字）。HUB.cheer('おしまい！')

 deal(seats,o={}){const n=o.n||13,step=o.step||40,L=seats.filter(Boolean);if(!L.length||matchMedia('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
  const f=o.from?.getBoundingClientRect?.(),fx=f?f.left+f.width/2:innerWidth/2,fy=f?f.top+f.height/2:innerHeight*.4,all=[];
  for(let k=0;k<n*L.length;k++){const r=L[k%L.length].getBoundingClientRect(),c=mk('div','hub-fly bk');document.body.appendChild(c);const w=c.offsetWidth,h=c.offsetHeight;c.style.left=fx-w/2+'px';c.style.top=fy-h/2+'px';
   const a=c.animate([{transform:'translate(0,0) rotate(0)'},{transform:`translate(${r.left+r.width/2-fx}px,${r.top+r.height/2-fy}px) rotate(${(k%3-1)*12}deg)`,opacity:.9}],{duration:260,delay:k*step,easing:'ease-out',fill:'forwards'});all.push(a.finished.then(()=>c.remove()))}
  return Promise.all(all)}})}
})();

