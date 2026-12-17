// 麻雀の結果の2画面（日本麻雀・四川で共通。手本は雀魂の終局：1枚目＝和了の手と役の行、2枚目＝暗い斜めの順位の帯）
// MJ.result({
//   title:'ロン'|'ツモ'|'流局'|'終局', win:true/false（自分の勝ち負けで見出しの色）, why:'1行の訳（2枚目の順位の上に出す）',
//   wins:[{who:'ハナ', hand:'牌の html', dora:'牌の html', ura:'牌の html', yaku:[['立直','1翻'],…], total:'30符 2翻', label:'満貫', pts:'8000点', notes:['1本場…']}],  ← 和了が無ければ [] で2枚目だけ
//   seats:[{name, face:'顔の丸の html（無くてよい）', score:25000, d:+8000, me:true}]  ← 上から順位の順
//   next:fn, nextLabel:'次の局', look:true（「場を見る」を出す）
// })  → 閉じる関数を返す。牌の html は各ゲームの tile() で作って渡す（牌の絵はゲームごとに違うため）
(()=>{
const css=`.mj-res{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:#050b18cc;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));box-sizing:border-box;color:#fff;font-family:inherit}
.mj-res[hidden]{display:none}
.mj-res .pg{display:flex;flex-direction:column;width:min(760px,100%);max-height:100%;background:linear-gradient(160deg,#16233fef,#0b1428f2);border:1px solid #ffffff22;border-radius:14px;box-shadow:0 10px 40px #000a;overflow:hidden}
.mj-res .bd{flex:1 1 auto;min-height:0;overflow:auto;padding:12px 16px}
.mj-res h2{margin:0 0 6px;text-align:center;font-size:26px;letter-spacing:.1em;color:var(--win,#ffe066);text-shadow:0 2px 0 var(--win-s,#9a3c00)}
.mj-res h2.lose{color:var(--lose,#ff9a5c);text-shadow:0 2px 0 var(--lose-s,#7a1c08)}
.mj-res .wy{text-align:center;margin:0 0 8px;font-size:14px;opacity:.9}
.mj-res .who{font-weight:700;margin:8px 0 4px;color:var(--win,#ffe066)}
.mj-res .hd>*{flex:0 1 auto;min-width:0;object-fit:contain} /* 和了の手は1段：狭ければ牌を縮める */
.mj-res .hd{display:flex;flex-wrap:nowrap;align-items:flex-end;gap:2px;margin:4px 0}
.mj-res .dr{display:flex;flex-wrap:wrap;align-items:center;gap:2px;font-size:12px;opacity:.9;margin:2px 0 6px}
.mj-res .dr span{margin:0 4px}
.mj-res .wn{display:grid;gap:4px 18px}@media (orientation:landscape){.mj-res .wn{grid-template-columns:1fr minmax(200px,38%);align-items:start}}
.mj-res .yk span{color:#fff}.mj-res .yk{display:grid;grid-template-columns:1fr auto;gap:2px 18px;font-size:16px;margin:4px 0}
.mj-res .yk b{font-weight:400;text-align:right;color:var(--win,#ffe066)}
.mj-res .tt{display:flex;align-items:baseline;justify-content:flex-end;gap:12px;margin-top:6px;border-top:1px solid #ffffff22;padding-top:6px}
.mj-res .tt .lb{font-size:28px;font-weight:800;color:var(--win,#ffe066);text-shadow:0 2px 0 var(--win-s,#9a3c00)}
.mj-res .tt .pt{font-size:22px;font-weight:700}
.mj-res .nt{font-size:12px;opacity:.8;text-align:right}
.mj-res .rk{display:flex;flex-direction:column;gap:8px;padding:4px 10px}
.mj-res .bn{display:flex;align-items:center;gap:10px;min-height:52px;padding:4px 18px;background:linear-gradient(90deg,#0d1a33f0,#1b2c52e6);border-left:4px solid #3b5a96;transform:skewX(-12deg)}
.mj-res .bn>*{transform:skewX(12deg)}
.mj-res .bn.me{border-left-color:var(--win,#ffe066);background:linear-gradient(90deg,#3a2a08f0,#1b2c52e6)}
.mj-res .bn .n{font-size:30px;font-weight:900;font-style:italic;width:1.2em;color:var(--win,#ffe066)}
.mj-res .bn .fc{width:40px;height:40px;flex:none}
.mj-res .bn .nm{flex:1;min-width:0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mj-res .bn .sc{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}
.mj-res .bn .d{width:5.5em;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}
.mj-res .p{color:var(--win,#ffe066)}.mj-res .m{color:var(--lose,#ff9a5c)}
.mj-res .ft{display:flex;gap:10px;justify-content:center;padding:10px 12px;border-top:1px solid #ffffff1a;flex:none}
.mj-res .ft button{white-space:nowrap;min-height:44px;padding:0 18px;border:0;border-radius:22px;font:inherit;font-size:16px;font-weight:700;background:#ffffff1f;color:#fff}
.mj-res .ft .go{flex:0 1 240px;background:linear-gradient(#ffc24a,var(--acc,#ff9a1f));color:#3a1d00}
.mj-res-back{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:61;min-height:44px;padding:0 18px;border:0;border-radius:22px;background:var(--acc,#ff9a1f);color:#3a1d00;font:inherit;font-weight:700}
@media (max-height:500px){.mj-res h2{font-size:20px;margin:0 0 2px}.mj-res .bd{padding:6px 12px}.mj-res .yk{font-size:14px}.mj-res .tt .lb{font-size:22px}.mj-res .bn{min-height:38px}.mj-res .bn .n{font-size:22px}.mj-res .bn .sc{font-size:18px}.mj-res .bn .fc{width:30px;height:30px}.mj-res .ft{padding:6px 10px}}
@media (max-width:480px){.mj-res .bn{padding:4px 10px;gap:6px}.mj-res .bn .sc{font-size:18px}.mj-res .bn .d{width:4.5em;font-size:13px}.mj-res .yk{font-size:14px}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const sg=n=>n>0?'+'+n:''+n;
let cur=null;
const result=o=>{
 if(cur)cur();
 const w=document.createElement('div');w.className='mj-res';document.body.appendChild(w);
 const wins=o.wins||[];
 const p1=()=>`<div class="pg"><div class="bd"><h2 class="${o.win?'':'lose'}">${E(o.title)}</h2>${wins.map(x=>`<div class="wn"><div>${wins.length>1||x.who?`<div class="who">${E(x.who)}</div>`:''}<div class="hd">${x.hand||''}</div>${x.dora||x.ura?`<div class="dr">${x.dora?`<span>ドラ</span>${x.dora}`:''}${x.ura?`<span>裏ドラ</span>${x.ura}`:''}</div>`:''}</div><div><div class="yk">${(x.yaku||[]).map(([a,b])=>`<span>${E(a)}</span><b>${E(b)}</b>`).join('')}</div><div class="tt">${x.total?`<span>${E(x.total)}</span>`:''}${x.label?`<span class="lb">${E(x.label)}</span>`:''}<span class="pt">${E(x.pts)}</span></div>${(x.notes||[]).map(t=>`<p class="nt">${E(t)}</p>`).join('')}</div></div>`).join('')}</div><div class="ft">${o.look?'<button type="button" class="lk">場を見る</button>':''}<button type="button" class="go">次へ</button></div></div>`;
 const p2=()=>`<div class="pg"><div class="bd">${wins.length?'':`<h2 class="${o.win?'':'lose'}">${E(o.title)}</h2>`}${o.why?`<p class="wy">${E(o.why)}</p>`:''}<div class="rk">${(o.seats||[]).map((s,i)=>`<div class="bn${s.me?' me':''}"><span class="n">${i+1}</span>${s.face?`<span class="fc">${s.face}</span>`:''}<span class="nm">${E(s.name)}</span><span class="sc">${E(s.score)}</span><span class="d ${s.d>0?'p':s.d<0?'m':''}">${s.d==null?'':sg(s.d)}</span></div>`).join('')}</div></div><div class="ft">${window.HUB?.leave?'<button type="button" class="qt">やめる</button>':''}${o.look?'<button type="button" class="lk">場を見る</button>':''}<button type="button" class="go">${E(o.nextLabel||'次の局')}</button></div></div>`;
 let pg=wins.length?1:2;
 const close=()=>{w.remove();document.querySelector('.mj-res-back')?.remove();if(cur===close)cur=null};
 const draw=()=>{w.innerHTML=pg==1?p1():p2();
  w.querySelector('.go').onclick=()=>{if(pg==1){pg=2;draw()}else{close();o.next&&o.next()}};
  const q=w.querySelector('.qt');if(q)q.onclick=()=>HUB.leave();
  const l=w.querySelector('.lk');if(l)l.onclick=()=>{w.hidden=true;const b=document.createElement('button');b.type='button';b.className='mj-res-back';b.textContent='結果に戻る';b.onclick=()=>{b.remove();w.hidden=false};document.body.appendChild(b)};
  w.querySelector('.go').focus()};
 draw();cur=close;return close};
window.MJ=Object.assign(window.MJ||{},{result});
})();
