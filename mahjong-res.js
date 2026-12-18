// 麻雀の結果の2画面（日本麻雀・四川で共通。手本は雀魂の終局：1枚目＝和了の手と役の行、2枚目＝暗い斜めの順位の帯）
// MJ.result({
//   title:'ロン'|'ツモ'|'流局'|'終局', win:true/false（自分の勝ち負けで見出しの色）, why:'1行の訳（2枚目の順位の上に出す）',
//   wins:[{who:'ハナ', face:'人物の絵の url（無くてよい）', hand:'牌の html', dora:'牌の html', ura:'牌の html', yaku:[['立直','1翻'],…], total:'30符 2翻', label:'満貫', pts:'8000点', notes:['1本場…']}],  ← 和了が無ければ [] で2枚目だけ
//   seats:[{name, pos:0〜3（0＝自分・1＝下家・2＝対面・3＝上家。札を置く向き）, img:'顔の絵の url', face:'顔の丸の html（無くてよい）', score:25000, d:+8000, me:true}]  ← 上から順位の順
//   next:fn, nextLabel:'次の局', look:true（「場を見る」を出す）
// })  → 閉じる関数を返す。牌の html は各ゲームの tile() で作って渡す（牌の絵はゲームごとに違うため）
(()=>{
const css=`.mj-res .av.bot{position:relative;color:transparent}.mj-res .av.bot::after{content:"";position:absolute;inset:0;z-index:1;border-radius:50%;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3E%3Cpath d='M10 3.2v2' stroke='%23cfd8dc' stroke-width='1.2'/%3E%3Ccircle cx='10' cy='3' r='1.1' fill='%23ffca28'/%3E%3Crect x='4.6' y='5.6' width='10.8' height='8.6' rx='2.4' fill='%23cfd8dc'/%3E%3Crect x='3.3' y='8.4' width='1.3' height='3' rx='.6' fill='%23cfd8dc'/%3E%3Crect x='15.4' y='8.4' width='1.3' height='3' rx='.6' fill='%23cfd8dc'/%3E%3Ccircle cx='7.8' cy='9.4' r='1.3' fill='%2300bcd4'/%3E%3Ccircle cx='12.2' cy='9.4' r='1.3' fill='%2300bcd4'/%3E%3Crect x='7.4' y='11.9' width='5.2' height='1' rx='.5' fill='%2337474f'/%3E%3Cpath d='M5.5 15.4h9l1.2 2.6H4.3z' fill='%2390a4ae'/%3E%3C/svg%3E") 50% 40%/86% no-repeat,radial-gradient(circle at 50% 35%,#546e7a,#263238);pointer-events:none}.mj-res{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:#050b18cc;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));box-sizing:border-box;color:#fff;font-family:inherit}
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
.mj-res .ft .go{flex:0 1 240px}
.mj-res-back{position:fixed;right:max(10px,env(safe-area-inset-right));bottom:max(10px,env(safe-area-inset-bottom));z-index:61;min-height:44px}
@media (max-height:500px){.mj-res h2{font-size:20px;margin:0 0 2px}.mj-res .bd{padding:6px 12px}.mj-res .yk{font-size:14px}.mj-res .tt .lb{font-size:22px}.mj-res .bn{min-height:38px}.mj-res .bn .n{font-size:22px}.mj-res .bn .sc{font-size:18px}.mj-res .bn .fc{width:30px;height:30px}.mj-res .ft{padding:6px 10px}}
@media (max-width:480px){.mj-res .bn{padding:4px 10px;gap:6px}.mj-res .bn .sc{font-size:18px}.mj-res .bn .d{width:4.5em;font-size:13px}.mj-res .yk{font-size:14px}}
.mj-res.v2{background:#050b1866;padding:0;display:block}
.mj-res .p1{position:absolute;inset:0;overflow:hidden}
.mj-res .p1 .band{position:absolute;left:-5%;right:-5%;top:6%;bottom:14%;background:linear-gradient(170deg,#fbf3df,#efe0bd);border-top:4px solid #c9a24a;border-bottom:4px solid #c9a24a;transform:skewY(-6deg);box-shadow:0 10px 40px #000a}
.mj-res .p1 .pf{position:absolute;left:0;bottom:0;width:42%;height:88%;background:50% 100%/contain no-repeat;filter:drop-shadow(0 6px 12px #0008)}
.mj-res .p1 .pf.pi{display:grid;place-items:center;filter:none}.mj-res .p1 .pf.pi .av{width:min(30vh,22vw);height:min(30vh,22vw);font-size:min(14vh,10vw);box-shadow:0 0 0 4px #e6c46e,0 8px 18px #0008}.mj-res .p2 .cd .fc.fi{background:none;border:0;border-radius:50%}.mj-res .p2 .cd .fc.fi .av{width:100%;height:100%;font-size:20px;box-shadow:0 0 0 2px #c9a24a}
.mj-res .p1 .pn{position:absolute;left:2%;bottom:18%;padding:6px 26px;background:#1d2a48e6;color:#fff;font-weight:700;font-size:16px;clip-path:polygon(0 0,100% 0,92% 100%,0 100%)}
.mj-res .p1 .kd{position:absolute;right:3%;top:9%;font-size:clamp(20px,5vh,34px);font-weight:900;color:#c0392b;letter-spacing:.1em;writing-mode:vertical-rl}
.mj-res .p1 .hd{position:absolute;left:35%;right:9%;top:9%;height:12%;display:flex;align-items:flex-end;gap:2px;margin:0}
.mj-res .p1 .hd>*{flex:0 1 auto;min-width:0;max-height:100%}
.mj-res .p1 .dr{position:absolute;left:45%;right:5%;top:25%;display:flex;gap:2px;align-items:center;color:#7a5a16;font-weight:800;font-size:14px;margin:0;opacity:1}
.mj-res .p1 .dr span{margin:0 6px 0 14px}
.mj-res .p1 .yk{position:absolute;left:46%;width:22%;top:37%;margin:0;font-size:clamp(13px,3.6vh,18px);color:#2b2b2b;gap:4px 14px}
.mj-res .p1 .yk span{color:#2b2b2b;font-weight:700}.mj-res .p1 .yk b{color:#8a5a00;font-weight:800}
.mj-res .p1 .hn{position:absolute;left:69%;top:36%;width:clamp(64px,16vh,96px);aspect-ratio:1;border-radius:50%;background:radial-gradient(#2a3550,#141c30);border:3px solid #c9a24a;color:#ffe066;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:clamp(14px,4vh,22px);text-align:center;line-height:1.1}
.mj-res .p1 .hn small{font-size:.6em;color:#fff;font-weight:600}
.mj-res .p1 .pt{position:absolute;right:5%;top:66%;font-size:clamp(34px,11vh,64px);font-weight:900;font-style:italic;color:#2b2b2b;text-shadow:0 2px 0 #fff;letter-spacing:.02em}
.mj-res .p1 .lb{position:absolute;right:5%;top:56%;font-size:clamp(18px,5vh,28px);font-weight:900;color:#c0392b}
.mj-res .p1 .nt{position:absolute;left:46%;top:58%;width:22%;margin:0;color:#5a4a2a;font-size:12px;text-align:left;opacity:1}
.mj-res .p1 .yk .nt{position:static;grid-column:1/-1;width:auto;margin:4px 0 0;font-weight:400} /* 注記は役の下に続ける（決め打ちの高さだと、役が4行で重なった） */
.mj-res .p1 .pn{left:calc(2% + env(safe-area-inset-left,0px))}.mj-res .p1 .kd{right:calc(3% + env(safe-area-inset-right,0px))}.mj-res .p1 .lb,.mj-res .p1 .pt,.mj-res .p1 .dr{right:calc(5% + env(safe-area-inset-right,0px))} /* iPhone 横の切り欠きの内側へ（跳満・名札が切り欠きに入っていた） */
.mj-res .p2 .tl2{width:max-content;max-width:calc(100vw - 2*max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px)) - 24px)} /* left:50% だと幅が半分に縮み、流局の説明が折り返して札の下に隠れた */
.mj-res .ft2{position:absolute;right:max(10px,env(safe-area-inset-right));bottom:max(8px,env(safe-area-inset-bottom));display:flex;gap:8px;z-index:2}
.mj-res .ft2 button{min-height:44px}

.mj-res .p2{position:absolute;inset:0}
.mj-res .p2 .tl2{position:absolute;left:50%;top:4%;transform:translateX(-50%);text-align:center;font-weight:800;font-size:18px;color:#fff;text-shadow:0 2px 4px #000}
.mj-res .p2 .tl2 small{display:block;font-size:13px;font-weight:600;opacity:.9}
.mj-res .p2 .cd{position:absolute;display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;align-items:center;column-gap:10px;width:clamp(200px,28vw,280px);padding:6px 12px;background:linear-gradient(170deg,#fbf3dfee,#efe0bdee);border:2px solid #c9a24a;border-radius:6px;color:#2b2b2b;box-shadow:0 6px 18px #0008;transform:translate(-50%,-50%) skewX(-8deg)}
.mj-res .p2 .cd>*{transform:skewX(8deg)}
.mj-res .p2 .cd .n{grid-row:1/3;font-size:34px;font-weight:900;font-style:italic;color:#8a5a00}.mj-res .p2 .cd .n small{font-size:.45em}
.mj-res .p2 .cd .nm{font-size:13px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mj-res .p2 .cd .sc{grid-column:2;font-size:22px;font-weight:900;font-variant-numeric:tabular-nums}
.mj-res .p2 .cd .fc{grid-row:1/3;grid-column:3;width:44px;height:44px;border:2px solid #c9a24a;border-radius:4px;background:#2a3550 50% 15%/cover no-repeat}
.mj-res .p2 .cd .d{position:absolute;right:58px;bottom:6px;font-size:14px;font-weight:800}
.mj-res .p2 .cd.me{border-color:#e6a52a;box-shadow:0 0 0 2px #ffd56a,0 6px 18px #0008}
.mj-res .p2 .ps0{left:50%;top:72%}.mj-res .p2 .ps1{left:77%;top:47%}.mj-res .p2 .ps2{left:50%;top:27%}.mj-res .p2 .ps3{left:23%;top:47%}.mj-res .p2 .cd .sc,.mj-res .p2 .cd .nm{color:#2b2b2b}.mj-res .p2 .cd{padding:3px 10px;width:clamp(190px,25vw,250px)}.mj-res .p2 .cd .n{font-size:28px}.mj-res .p2 .cd .sc{font-size:20px}.mj-res .p2 .cd .fc{width:40px;height:40px}
.mj-res .p2 .wyb{position:absolute;left:50%;top:46%;transform:translate(-50%,-50%);max-width:30vw;text-align:center;font-size:13px;color:#fff;text-shadow:0 1px 3px #000}
.mj-res .p2 .m{color:#c0392b}.mj-res .p2 .p{color:#1d7a3a}
@media (orientation:portrait){.mj-res .p1 .band{top:4%;bottom:6%;transform:skewY(-3deg)}.mj-res .p1 .pf{width:60%;height:34%;left:auto;right:0;bottom:8%}.mj-res .p1 .pn{bottom:9%}.mj-res .p1 .kd{writing-mode:horizontal-tb;top:7%;right:6%}.mj-res .p1 .hd{left:4%;right:4%;top:14%;height:6%}.mj-res .p1 .dr{left:4%;right:4%;top:22%;flex-wrap:wrap}.mj-res .p1 .yk{left:6%;width:56%;top:28%}.mj-res .p1 .hn{left:auto;right:6%;top:30%}.mj-res .p1 .lb{top:48%;right:6%}.mj-res .p1 .pt{top:54%;right:6%}.mj-res .p1 .nt{left:6%;top:50%;width:50%}
.mj-res .p2 .cd{width:min(80vw,280px)}.mj-res .p2 .ps0{top:80%}.mj-res .p2 .ps1{left:50%;top:60%}.mj-res .p2 .ps2{top:20%}.mj-res .p2 .ps3{left:50%;top:40%}.mj-res .p2 .wyb{top:10%;max-width:90vw}}
/* 斜めの帯は画面の中の四角を clip-path で切る（skew で画面の外へはみ出していた）。縁の金は外側、中のクリーム色は ::before */
.mj-res .p1 .band{left:0;right:0;top:0;bottom:0;transform:none;border:0;box-shadow:none;background:#c9a24a;--a:6%;--b:86%;--s:5.25vw;clip-path:polygon(0 calc(var(--a) + var(--s)),100% calc(var(--a) - var(--s)),100% calc(var(--b) - var(--s)),0 calc(var(--b) + var(--s)))}.mj-res .p1 .band::before{content:'';position:absolute;inset:0;background:linear-gradient(170deg,#fbf3df,#efe0bd);clip-path:polygon(0 calc(var(--a) + var(--s) + 4px),100% calc(var(--a) - var(--s) + 4px),100% calc(var(--b) - var(--s) - 4px),0 calc(var(--b) + var(--s) - 4px))}@media (orientation:landscape){.mj-res .p1 .lb{top:47%}.mj-res .p1 .pt{top:57%}} /* 点の字が帯の下の縁をまたいでいた */@media (orientation:portrait){.mj-res .p1 .band{top:0;bottom:0;transform:none;--a:4%;--b:94%;--s:2.62vw}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const sg=n=>n>0?'+'+n:''+n;
let cur=null;
const result=o=>{
 if(cur)cur();
 const w=document.createElement('div');w.className='mj-res';document.body.appendChild(w);
 const wins=o.wins||[];
 w.classList.add('v2');let wi=0;
 const ftr=(g,lk)=>`<div class="ft2">${lk&&o.look?'<button type="button" class="lk hub-btn b3">場を見る</button>':''}${g}</div>`;
 // 1枚目（雀魂の和了）：斜めの帯、左に和了った人の絵と名前、右上に手牌・ドラ・裏ドラ、役の行と翻の丸、大きな点、右下に小さな「確認」
 const p1=()=>{const x=wins[wi];const hn=(x.total||'').match(/(\d+)翻/),fu=(x.total||'').match(/(\d+)符/);return `<div class="p1"><div class="band"></div>${x.ic?`<div class="pf pi"><span class="av c${+x.ic[0]}${x.ic[2]?" bot":""}">${E(x.ic[1])}</span></div>`:x.face?`<div class="pf" style="background-image:url(${E(x.face)})"></div>`:''}<div class="pn">${E(x.who)}</div><div class="kd">${E(o.title)}</div><div class="hd">${x.hand||''}</div>${x.dora||x.ura?`<div class="dr">${x.dora?`<span>ドラ</span>${x.dora}`:''}${x.ura?`<span>裏ドラ</span>${x.ura}`:''}</div>`:''}<div class="yk">${(x.yaku||[]).map(([a,b])=>`<span>${E(a)}</span><b>${E(b)}</b>`).join('')}${(x.notes||[]).length?`<p class="nt">${(x.notes||[]).map(E).join('<br>')}</p>`:''}</div>${hn||x.total?`<div class="hn">${hn?`${hn[1]}<small>翻</small>`:E(x.total)}${fu?`<small>${fu[1]}符</small>`:''}</div>`:''}${x.label?`<div class="lb">${E(x.label)}</div>`:''}<div class="pt">${E(x.pts)}</div></div>${ftr('<button type="button" class="go">確認</button>',true)}`};
 // 2枚目（雀魂の点の移り）：卓の上に4人の札を席の向きに十字に置く（順位・名前・点・増減・顔）
 const p2=()=>`<div class="p2"><div class="tl2">${E(o.title)}${o.why?`<small>${E(o.why)}</small>`:''}</div>${(o.seats||[]).map((s,i)=>`<div class="cd ps${s.pos??i}${s.me?' me':''}"><span class="n">${i+1}<small>位</small></span><span class="nm">${E(s.name)}</span><span class="sc">${E(s.score)}</span>${s.d?`<span class="d ${s.d>0?'p':'m'}">${sg(s.d)}</span>`:''}${s.ic?`<span class="fc fi"><b class="av c${+s.ic[0]}${s.ic[2]?" bot":""}">${E(s.ic[1])}</b></span>`:`<span class="fc"${s.img?` style="background-image:url(${E(s.img)})"`:''}></span>`}</div>`).join('')}</div>${ftr(`${window.HUB?.leave?'<button type="button" class="qt hub-btn b3">やめる</button>':''}<button type="button" class="go">${E(o.nextLabel||'次の局')}</button>`,true)}`;
 let pg=wins.length?1:2;
 const close=()=>{w.remove();document.querySelector('.mj-res-back')?.remove();if(cur===close)cur=null};
 const draw=()=>{w.innerHTML=pg==1?p1():p2();
  w.querySelector('.go').onclick=()=>{if(pg==1){if(wi<wins.length-1)wi++;else pg=2;draw()}else{close();o.next&&o.next()}};
  const q=w.querySelector('.qt');if(q)q.onclick=()=>HUB.leave();
  const l=w.querySelector('.lk');if(l)l.onclick=()=>{w.hidden=true;const b=document.createElement('button');b.type='button';b.className='mj-res-back';b.textContent='結果に戻る';b.onclick=()=>{b.remove();w.hidden=false};document.body.appendChild(b)};
  w.querySelector('.go').focus()};
 draw();cur=close;return close};
window.MJ=Object.assign(window.MJ||{},{result});
})();
