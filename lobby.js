// 全ゲーム共通の入口の板（案A）。各ゲームの #dlb を同じ並びに組み直すだけで、lobby()・join()・保存のキーはゲームのまま使う
// 並び：ゲーム名 → 1人で（ゲームの設定・CPU の強さ・主ボタン）→ オンライン（卓）→ 名前・テーマ（たたむ）→ ‹ ほかのゲーム
// 結果の板には「やめてトップへ」を足す。トップの「最近遊んだ」のため、開いたゲームを hub-last に残す
(()=>{
const d=document.getElementById('dlb');if(!d)return;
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
button.ent-home{display:block;border:0;width:100%;margin-top:8px;background:none;box-shadow:none;color:#1f5f9a}
.ent-foot{display:flex;gap:8px}.ent-foot button{flex:1}
#res button.ent-top{display:block;margin:8px auto 0;min-height:40px;background:none;box-shadow:none;border:0;color:#7a5a2a;font-size:14px;text-decoration:underline}
#top button.sm{min-height:40px;border-radius:20px}`));
// 1人で：ゲームの設定（名前とテーマの間にある h3＋.lvs）をそのまま移す
const one=mk('section','ent-1','<h3>1人で（CPU戦）</h3>');
for(let e=nmr.nextElementSibling;e&&e!==skH;){const n=e.nextElementSibling;one.appendChild(e);e=n}
const lv=mk('button','ent-lv');lv.type='button';
lv.onclick=()=>{const b=document.getElementById('lvb');if(b)b.click()};
one.appendChild(lv);
lbcr.querySelector('button').textContent='対局に戻る';
solo.textContent='1人で対局';solo.className='go ent-go';
one.append(lbcr,solo); // lbcr が出ているとき（対局中）は「対局に戻る」が主、「1人で対局」は最初から
const on=mk('section','ent-on');onH.textContent='オンライン対戦';on.append(onH,onP,tbs);
const me=mk('details','ent-me','<summary>名前・テーマ</summary>');me.append(nmr,skH,skr);
home.className='ent-home';home.textContent='‹ ほかのゲーム';
const rest=[...d.children].filter(e=>e.tagName!='H2'); // 残りは空になった .btns と版の表示だけ
d.append(one,on,me,home);
const rk=q('#rank'); // 成績・ランキング（rank.js）は「‹ ほかのゲーム」の横
if(rk){const f=mk('div','ent-foot');home.replaceWith(f);rk.className='ent-home';f.append(home,rk)}
for(const e of rest)if(!e.textContent.trim())e.remove();else d.appendChild(e);
// 強さの表示は上の列の「CPU：○○」と同じにする（開くたびに写す）
const sync=()=>{const b=document.getElementById('lvb');solo.textContent=lbcr.hidden?'1人で対局':'最初から1人で対局';lv.innerHTML=`CPU の強さ<b>${b?b.textContent.replace(/^CPU：/,''):''}</b>`;lv.hidden=!b};
new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:['open']});document.addEventListener('close',sync,true);sync(); // 強さの板を閉じたら写し直す
// 結果の板：やめてトップへ
const res=document.getElementById('res');
if(res)new MutationObserver(()=>{if(!res.hidden&&res.querySelector('.btns')&&!res.querySelector('.ent-top')){const b=mk('button','ent-top','やめてトップへ');b.type='button';b.onclick=()=>location.href='./';res.appendChild(b)}})
 .observe(res,{childList:true,attributes:true,attributeFilter:['hidden']});
})();
