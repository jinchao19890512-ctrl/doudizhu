// 花札系（マッコ・花札）の共通の台：한게임 신맞고（スマホ版・横）の画面の約束事。gostop-ui.css と一緒に読む
// 使い方：<div id="gs"></div> を置き、GS.init({card,month,slots,groups,counters}) のあと、描くたびに
//  GS.cap(自分0/相手1,ids,{cnt,badge}) GS.pt(0/1,点) GS.field(ids,{deck,wait}) GS.hand(ids,{mark,sel,dummy}) GS.nt(0/1,{nm,sub,left,first,fm,cpu})
//  GS.mul([{t,x}],見出し) ※ cap の o.groups で束の分け方をその都度渡せる（국진の数え方） GS.btns(html) GS.turn('me'|'op'|null) GS.say(字,月) GS.ask({q,sub,l:[id,字],r:[id,字]}) GS.pick2(ids,q) GS.shake(ids,字,ms) GS.result(o) GS.close(板) GS.note(字,ms)
// 押した物の処理はゲームの側（ボタンの id・.cd[data-id]・[data-dm]・[data-pk] をゲームの click で受ける）
// 横は手本の画面写真 1126×634 の比のまま。縦（手本に無い）は同じ部品を上から 相手の名札→相手の取り札→場→自分の取り札→名札・倍・ボタン→手札（5枚×2段）に積む
(function(){
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const GEM=(c,k)=>`<svg viewBox="0 0 30 25" preserveAspectRatio="none"><defs><linearGradient id="gmk${k}" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${c[1]}"/><stop offset=".55" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><path d="M5.5 2h19q4.2 0 2.2 3.8L17.8 21.2q-2.8 3.6-5.6 0L3.3 5.8Q1.3 2 5.5 2z" fill="url(#gmk${k})" stroke="#4f5963" stroke-width="2.6" stroke-linejoin="round"/><path d="M5.5 2h19q4.2 0 2.2 3.8L17.8 21.2q-2.8 3.6-5.6 0L3.3 5.8Q1.3 2 5.5 2z" fill="none" stroke="#dfe5ea" stroke-width="1" stroke-linejoin="round" transform="translate(15 12) scale(.86) translate(-15 -12)"/><ellipse cx="8.5" cy="6.2" rx="2.4" ry="1.6" fill="#fff" opacity=".9"/></svg>`; // 신맞고の選ぶ印（角の丸い下向きの三角のカーソル、濃い灰の縁＋内の白い線・水色の光沢・左上の光）。手本 handmark 1:31 を拡大して形を合わせた
const BOMB='<svg viewBox="0 0 26 22"><circle cx="11" cy="13" r="8" fill="#1b1b1b" stroke="#fff" stroke-width="1.2"/><path d="M15 7q3-5 7-4" fill="none" stroke="#c9a46b" stroke-width="1.8"/><circle cx="22.5" cy="3" r="2.5" fill="#ffb02e"/><circle cx="8.5" cy="10" r="2" fill="#fff8"/></svg>';
const MK={blue:GEM(['#1fa9e0','#c9f3ff'],'b'),silver:GEM(['#9aa5b0','#f4f7fa'],'s'),bomb:BOMB};
const O={card:()=>'',month:id=>id>>2,slots:10,groups:[],counters:[]};
let G,V=false,peek=false,KW=0,FW=0; // 取り札・場の札の幅（px。CSS の calc は getComputedStyle で数にならない）
// 場の枠（手本 03_image_04・08_image_01 で測った位置）。山の中心から、横は枠の間隔 g（札の幅×1.6）、縦は札の高さ fh。埋まる順は内側から
const SLOT=[[-1.14,-.5],[.78,-.5],[-.97,.873],[.94,.873],[-2.13,-.5],[1.78,-.5],[-1.97,.873],[1.94,.873],[-3.13,-.5],[2.78,-.5],[-2.97,.873],[2.94,.873]];
// 縦（手本に無い）：山の左右と上下の3段に4つずつ。横は札の幅 fw、縦は札の高さ fh
const SLOTV=[[-1.45,0],[1.45,0],[-1.25,-1.15],[1.25,-1.15],[-1.25,1.15],[1.25,1.15],[-2.75,0],[2.75,0],[-2.55,-1.15],[2.55,-1.15],[-2.55,1.15],[2.55,1.15]];
let SL={};
function init(o){
 Object.assign(O,o);G=$('#gs');
 G.innerHTML='<div id="res" hidden></div><div class="gs-cap" id="opcap"></div><div class="gs-pt" id="optl"></div><div class="gs-yk ent-hint" id="ophint"></div><div id="mid"></div><div class="gs-yk ent-hint" id="myhint"></div><div class="gs-pt" id="mytl"></div><div class="gs-cap" id="mycap"></div>'
  +'<div id="side"><div class="gs-nt" id="opnt"></div><div id="mul"></div><div class="gs-bt"></div><div class="gs-nt" id="mynt"></div><div id="gsb2"></div></div><div id="hand"></div>';
 G.addEventListener('click',e=>{if(e.target.closest('.gs-see')){peek=!peek;G.classList.toggle('gs-peek',peek);for(const b of G.querySelectorAll('.gs-see'))b.textContent=peek?'問いに戻る':'場を見る'}});
 addEventListener('keydown',e=>{if(e.key!='1'&&e.key!='2'||document.querySelector('dialog[open]'))return;const k=+e.key-1; // [1][2]（手本の板の番号）
  const b=[...G.querySelectorAll('.gs-bd:not([hidden]) .two button,.gs-bd:not([hidden]) [data-pk],#res:not([hidden]) .two button')][k];if(b)b.click()});
 lay();new ResizeObserver(lay).observe(G);
}
// 大きさ：横は手本の比、縦は積む。--W・--H・--L と、縦の時は各部品の位置をここで入れる
function lay(){
 const W=G.clientWidth,H=G.clientHeight,s=G.style;if(!W||!H)return;V=H>W;G.classList.toggle('gs-v',V);
 s.setProperty('--W',W+'px');s.setProperty('--H',H+'px');
 const P=(sel,x,y,w,h)=>{const e=G.querySelector(sel);if(!e)return;e.style.cssText=V?`left:${x}px;top:${y}px;width:${w}px;height:${h}px`:''};
 if(!V){KW=H*.101*.69;FW=H*.15*.653;s.setProperty('--L',Math.round(W*.777)+'px');s.setProperty('--hw',Math.min(H*.248*.66,W/O.slots-8)+'px');
  for(const k of['--kh','--kw','--fh','--fw','--pt'])s.removeProperty(k);P('#opcap');P('#mycap');P('#mid');P('#hand');P('#side');P('#optl');P('#mytl');P('#ophint');P('#myhint');P('#opnt');return}
 // 縦：375×667・390×844 で、はみ出しなし・押す所 44px 以上
 const per=Math.ceil(O.slots/2),hw=Math.min((W-8)/per-8,H*.12/1.515),hh=hw*1.515,handH=2*(hh+10)+6;
 const kh=Math.min(64,Math.max(40,H*.072)),bandH=kh+6,ptH=26,ntH=50,rowH=Math.max(52,H*.085);
 s.setProperty('--L',W+'px');s.setProperty('--hw',hw+'px');s.setProperty('--per',per);s.setProperty('--kh',kh+'px');KW=kh*.69;s.setProperty('--kw',kh*.69+'px');
 let y=0;P('#opcap',0,y=ntH+2,W,bandH);y+=bandH;P('#ophint',4,y,W*.62,ptH);P('#optl',W*.66,y,W*.34,ptH);y+=ptH;
 const hy=H-handH,sy=hy-rowH-4,my=sy-bandH,mty=my-ptH;
 P('#mid',0,y,W,mty-y);P('#myhint',4,mty-18,W*.62,44);P('#mytl',W*.66,mty,W*.34,ptH);P('#mycap',0,my,W,bandH);P('#side',0,sy,W,rowH);P('#hand',0,hy,W,handH);
 const fH=mty-y,fh=Math.min(fH/3.45,((W-8)/7.4)/.653);s.setProperty('--fh',fh+'px');s.setProperty('--fw',fh*.653+'px');FW=fh*.653;s.setProperty('--fy',y+'px');s.setProperty('--fH',fH+'px');
 const on=G.querySelector('#opnt');if(on)on.style.cssText=`position:absolute;left:52px;right:52px;top:${-sy}px;height:${ntH}px`; // #side（手札の上の段）の中から上の列へ // 縦は上の列（‹ ≡ の間）に相手の名札
}
// 取り札の帯：光・たね・短冊・かすの束を決まった位置に。右下に枚数（かす n/10、点が付けば「N点」）、右端に回数の縦の欄
function cap(p,ids,o={}){
 const el=$(p?'#opcap':'#mycap'),bw=el.clientWidth,kw=KW,cw=66,x0=p&&!V?Math.max(bw*.01,52):bw*.01,at=[x0,bw*.137,bw*.323,bw*.511];at[1]=Math.max(at[1],x0+kw+8);
 const GR=o.groups||O.groups,gs=GR.map(g=>ids.filter(g.has)),B=x=>O.month(x)>=12; // B：おまけ札（月12）。真ん中の数の絵が次の札で隠れた（縦で見える所 0〜25%）ので、次の札との間を札の .72 枚分空ける
 el.innerHTML='<svg class="gs-busy" aria-hidden="true"></svg>'+gs.map((cs,k)=>{if(!cs.length)return'';const max=(k<3?at[k+1]:bw-cw)-at[k]-6,nb=cs.slice(0,-1).filter(B).length,no=cs.length-1-nb,bs=nb?Math.min(kw*.72,Math.max(3,max-kw-no*3)/nb):0,st=no?Math.max(3,Math.min(kw*.62,(max-kw-nb*bs)/no)):0,b=GR[k].badge?GR[k].badge(cs):{t:cs.length};
  return`<div class="gs-g" style="left:${at[k]}px" title="${esc(GR[k].name)}">${cs.map((x,i)=>O.card(x,(o.nw&&o.nw.has(x)?'nw':'')).replace('class="cd',`style="margin-left:${i?(B(cs[i-1])?bs:st)-kw:0}px" class="cd`)).join('')}<i class="${b.p?'p':''}">${esc(b.t)}</i></div>`}).join('')
  +(O.counters.length?`<div class="gs-ct">${O.counters.map((t,k)=>{const n=(o.cnt||[])[k]|0;return`<span class="${n?'n':''}"><b>${n}</b>${esc(t)}</span>`}).join('')}</div>`:'');
}
const pt=(p,n)=>{$(p?'#optl':'#mytl').innerHTML=`<b>${n|0}</b>点`};
// 場：山を真ん中に、月の束をまわりの決まった枠に（場にある間は同じ枠）。縦は枠の間が札の0.3枚分しかないので、束のずらしを小さく（3枚で .2 枚・.12 枚）
function geo(){const m=$('#mid'),W=m.clientWidth,H=G.clientHeight,fw=FW,fh=fw/.653;
 return V?{X:W/2,Y:m.clientHeight/2,fw,fh}:{X:W*.507,Y:H*.323,fw,fh}}
function field(ids,o={}){
 const m=$('#mid'),{X,Y,fw,fh}=geo(),g=V?fw:fw*1.6*Math.max(1,(m.clientWidth/G.clientHeight)/(16/9*.777)),T=V?SLOTV:SLOT,by={};for(const id of ids)(by[O.month(id)]??=[]).push(id);
 for(const k in SL)if(!by[k])delete SL[k];const used=new Set(Object.values(SL));
 for(const k of Object.keys(by).sort((a,b)=>a-b))if(SL[k]==null){const i=T.findIndex((_,j)=>!used.has(j));SL[k]=i;used.add(i)}
 m.innerHTML=`<div class="gs-dk" id="dk" style="left:${X}px;top:${Y}px"><div class="bk"></div>${o.wait!=null?O.card(o.wait,''):''}</div>`
  +Object.keys(by).map(k=>{const[a,b]=T[SL[k]];return`<div class="gs-mg" data-m="${k}" style="left:${X+a*g}px;top:${Y+b*fh}px">${by[k].map((id,i)=>O.card(id,o.cls&&o.cls(id)||'').replace('class="cd',`style="left:${i*fw*(V?.1:.16)}px;top:${i*fh*(V?.06:.1)}px" class="cd`)).join('')}</div>`}).join('');
}
// 手札：枠の数だけ左詰め（空いた枠は薄い枠のまま）。印：場に同じ月＝宝石（青・銀）、爆弾にできる札＝爆弾。爆弾の後の「めくるだけ」は手札の枠に爆弾の札で
function hand(ids,o={}){
 const mk=o.mark||{},d=o.dummy|0;let h='';
 for(let i=0;i<O.slots;i++){
  if(i<ids.length)h+=`<div class="gs-sl${o.sel===ids[i]?' gs-sel':''}">${O.card(ids[i],o.cls&&o.cls(ids[i])||'')}${MK[mk[ids[i]]]?`<span class="gs-mk">${MK[mk[ids[i]]]}</span>`:''}</div>`;
  else if(i<ids.length+d)h+=`<div class="gs-sl"><button class="gs-dm" data-dm="1" aria-label="めくるだけ">${BOMB}めくるだけ</button></div>`;
  else h+='<div class="gs-sl"></div>';
 }
 $('#hand').innerHTML=h;
}
const nt=(p,o)=>{$(p?'#opnt':'#mynt').innerHTML=`<svg class="gs-busy" aria-hidden="true"></svg>${o.first?`<span class="fm">${esc(o.fm||'先')}</span>`:''}<span class="av${o.cpu?' cpu':''} c${p?1:0}">${esc(String(o.nm||'').slice(0,1))}</span><span class="nm">${esc(o.nm)}</span><span class="sb">${esc(o.sub)}</span>${o.left!=null?`<span class="gs-bar" title="残り${o.left}枚">${'<i></i>'.repeat(o.left)}</span>`:''}`};
const mul=(l,hd)=>{$('#mul').innerHTML=(l.length||hd?`<ul>${hd?`<li class="hd">${esc(hd)}</li>`:''}${l.map(x=>`<li>${esc(x.t)} ×${x.x}</li>`).join('')}</ul>`:'')+(l.length?`<b>×${l.reduce((a,x)=>a*x.x,1)}</b>`:'<b class="x1">×1</b>')}; // hd：見出しの1行（花札の月）
const turn=w=>{$('#hand').classList.toggle('gs-on',w=='me');$('#opcap').classList.toggle('gs-on',w=='op')};
// できごとの字：その月の束（無ければ山）の上に
function say(t,m){
 const g=m!=null&&G.querySelector(`#mid .gs-mg[data-m="${m}"]`),a=g||G.querySelector('#mid .gs-dk');if(!a)return; // 신맞고どおり、札のできごと（뻑・쪽など）はその束の上に小さく、続行・上がり・役は場の真ん中に大きく
 const r=a.getBoundingClientRect(),q=G.getBoundingClientRect(),e=document.createElement('div');e.className='gs-say'+(g?' sm':'');e.textContent=t;
 e.style.left=r.left-q.left+r.width/2+'px';e.style.top=r.top-q.top+(g?0:r.height/2)+'px';G.appendChild(e);{const mw=(q.width-16)/1.3;if(e.offsetWidth>mw)e.style.fontSize=parseFloat(getComputedStyle(e).fontSize)*mw/e.offsetWidth+'px';const h=e.offsetWidth*.65;e.style.left=Math.min(Math.max(r.left-q.left+r.width/2,h+8),q.width-h-8)+'px'} // 画面の幅に収める（縦で左右にはみ出した）setTimeout(()=>e.remove(),1300);
}
// 真ん中の板。同じ中身なら描き直さない（押している最中に消えない）
function board(id,html,see){
 let e=G.querySelector('#'+id);if(!e){e=document.createElement('div');e.id=id;e.className='gs-bd';G.appendChild(e)}
 const k=html+(see?1:0);if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=html;if(see){const b=document.createElement('button');b.className='gs-see';b.type='button';b.textContent=peek?'問いに戻る':'場を見る';e.appendChild(b)}}
 e.hidden=false;return e;
}
// 短い知らせ（押しても進まない理由・ヒントの理由・役の意味）：場の上に1行、ms で消える
function note(t,ms=1800,top){if(!t||!G)return;let e=G.querySelector('.gs-note');if(!e){e=document.createElement('div');e.className='gs-note';}e.classList.toggle('top',!!top);if(!e.parentNode){e.setAttribute('role','status');G.appendChild(e)}e.textContent=t;e.hidden=false;e.style.top=e.style.left=e.style.maxWidth='';e.classList.toggle('vrow',!top);if(!top){const c=G.querySelector('#ophint'),g=G.getBoundingClientRect(),r=c&&c.getBoundingClientRect(),pt=G.querySelector('#optl').getBoundingClientRect(),x0=Math.max(r.left,...[...c.children].map(s=>s.getBoundingClientRect().right))-g.left+8,x1=pt.left-g.left-6;if(r&&r.height){e.style.top=r.top-g.top+'px';e.style.left=(x0+x1)/2+'px';e.style.maxWidth=x1-x0+'px'}} // 場札に重ねず、上の役の進みの1行の空いた所に（役の進みは隠さない）
 if(top){const c=G.querySelector('#opcap'),g=G.getBoundingClientRect(),r=c&&c.getBoundingClientRect(),h=G.querySelector('.ent-hint'),hr=h&&h.getBoundingClientRect(),x0=hr&&hr.width&&hr.right<g.left+g.width/2&&Math.abs(hr.top+hr.height/2-r.top-r.height/2)<r.height?hr.right-g.left+4:0;if(r&&r.height){e.style.top=r.top-g.top+Math.max(0,(r.height-e.offsetHeight)/2)+'px';if(x0){e.style.left=(x0+(r.right-g.left))/2+'px';e.style.maxWidth=r.right-g.left-x0-8+'px'}}} // 親決めの理由はまだ空の相手の取り札の段に（縦横とも場札に重ねない）
 clearTimeout(note.t);note.t=setTimeout(()=>e.hidden=true,ms)}
function close(id){if(id=='gsq')think();const e=G&&G.querySelector('#'+id);if(e){e.hidden=true;e.dataset.k=''}if(!G.querySelector('.gs-bd:not([hidden])')){peek=false;G.classList.remove('gs-peek')}}
const think=t=>{const n=$('#opnt');if(n){n.classList.toggle('gs-think',!!t);n.dataset.w=t||''}}; // 신맞고は場の上に待ちの帯を出さない：相手の名札が光り、名札の中に小さな字
const ask=o=>!o.l?(close('gsq'),think(o.q.replace(/<[^>]*>/g,''))):(think(),board(o.cs?'gsa':'gsq',`<h3>${o.q}</h3>${o.subH?`<p>${o.subH}</p>`:o.sub?`<p>${esc(o.sub)}</p>`:''}${o.cs?`<div class="cs">${o.cs.map(x=>O.card(x,'')).join('')}</div>`:''}${o.l?`<div class="two"><button class="hub-btn b2 l" id="${o.l[0]}">${o.l[1]}</button><button class="hub-btn r" id="${o.r[0]}">${o.r[1]}</button></div>`:''}`,!!o.l)); // l・r が無ければ相手が決めている間の板（手本の「고스톱결정중」。時計は出さない）。※今は帯を出さず think() で名札を光らせる。cs（札）があれば三枚見せ・爆弾の問いの板（手本 shake-ask：問い・札・いいえ／はい）
const pick2=(ids,q)=>board('gsp',`<h3>${esc(q)}</h3><div class="cs">${ids.map((x,i)=>`<button type="button" class="pick" data-pk="${x}">${O.card(x,'')}</button>`).join('')}</div>`,true);
function shake(ids,t,ms=1000){const e=board('gsk',`<h3>${esc(t)}</h3><div class="cs">${ids.map(x=>O.card(x,'')).join('')}</div>`);clearTimeout(shake.t);shake.t=setTimeout(()=>close('gsk'),ms);return e}
// 勝ちは上のリボン（手本 result-win）、負けは雲（手本 result-6m32）
const RIB='<svg viewBox="0 0 240 72" aria-hidden="true"><path d="M2 24h44v40H2l12-20z" class="d"/><path d="M238 24h-44v40h44l-12-20z" class="d"/><path d="M24 12Q120-4 216 12v44Q120 40 24 56z" class="f" stroke-width="3"/></svg>',
 CLOUD='<svg viewBox="0 0 200 92" aria-hidden="true">'+['#aab6c0','#f4f7f9'].map((f,k)=>`<g fill="${f}">${[[48,58,28],[82,36,30],[118,32,30],[152,54,28],[100,62,30],[70,66,22],[132,66,22]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r+(k?0:3)}"/>`).join('')}</g>`).join('')+'</svg>';
// 結果の板：上に勝ち負け、大きな点、点線の下に「くわしく」と「N点 × 倍」、下に「やめる」「続ける」
function result(o){
 const e=$('#res');e.className='gs-res'+(o.win?' w':'');e.hidden=false;const k=JSON.stringify(o);if(e.dataset.k===k)return e;e.dataset.k=k;
 const av=o.wl=='流れ'?null:G.querySelector(o.win?'#mynt .av':'#opnt .av'); // 신맞고どおり板の右上に勝った側の人物（自前の頭文字の札）
 e.innerHTML=(av?`<i class="gs-rav ${(av.className.match(/c\d/)||[''])[0]}">${esc(av.textContent)}</i>`:'')+(o.win?'<i class="gs-cf"></i>':'')+`<span class="wl">${o.win?RIB:o.wl=='負け'?CLOUD:''}<b>${esc(o.wl)}</b></span><p class="am">${esc(o.amt)}</p><div class="ln"><button type="button" class="gs-dtb">くわしく ${o.open?'▴':'▾'}</button><span>${esc(o.calc)}</span></div>${o.open?`<div class="dt">${o.detail}</div>`:''}<div class="two"><button class="hub-btn b2 l ent-top" id="${o.l[0]}">${esc(o.l[1])}</button><button class="hub-btn r" id="${o.r[0]}">${esc(o.r[1])}</button></div>${o.see?`<button type="button" class="gs-rv" id="${o.see[0]}">${esc(o.see[1])}</button>`:''}`; // 「場を見る」は8ゲーム共通の結果の板の決まり（手本には無い）
 return e;
}
function deal(){ // 신맞고どおり、配る時に札が山から場・手札へ1枚ずつ飛ぶ。かかる ms を返す（CPU はそれを待つ）
 requestAnimationFrame(()=>{const d=G.querySelector('#mid .gs-dk');if(!d)return;const r=d.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  [...G.querySelectorAll('#mid .gs-mg .cd,.gs-sl .cd')].forEach((e,i)=>{const b=e.getBoundingClientRect();e.animate([{transform:`translate(${cx-b.left-b.width/2}px,${cy-b.top-b.height/2}px) scale(.6)`,opacity:0},{opacity:1,offset:.15},{transform:'none',opacity:1}],{duration:380,delay:i*55,easing:'ease-out',fill:'backwards'})})});
 return 1500}
window.GS={init,deal,lay,cap,pt,field,hand,nt,mul,turn,say,ask,pick2,shake,result,close,note,btns:h=>{const b=G.querySelector('.gs-bt');if(b.dataset.k!==h){b.dataset.k=h;b.innerHTML=h}},b2:h=>{$('#gsb2').innerHTML=h},MK};
})();
// 結果の後の「場を見る」中の共通の「結果に戻る」（.ent-back）は、スキンによらず同じ所に：横＝右の列の空いた段（外したボタンの列の所）、縦＝名札の左の欄（#mul、「結果に／戻る」の2行にして欄の幅に収める。名札・札に重ならない）。どちらも札に重ならない（指示役 12-18）
new MutationObserver(()=>{const b=document.querySelector('.ent-back'),g=document.getElementById('gs');if(!b||b.hidden||!g||!document.body.classList.contains('ent-peek'))return;requestAnimationFrame(()=>{const v=g.classList.contains('gs-v'),t=g.querySelector(v?'#mul':'.gs-bt'),r=t&&t.getBoundingClientRect();if(!r||!r.width)return;const s=b.style;s.setProperty('transform','none','important');if(v){s.setProperty('max-width','min('+r.width+'px,calc(3em + 26px))','important');s.setProperty('white-space','normal','important');s.setProperty('line-height','1.2','important');s.setProperty('padding','0 12px','important')}else['max-width','white-space','line-height','padding'].forEach(k=>s.removeProperty(k));const c=(v,m)=>Math.min(m-4,Math.max(4,v));s.setProperty('left',c(r.left+(r.width-b.offsetWidth)/2,innerWidth-b.offsetWidth)+'px','important');s.setProperty('top',c(r.top+(r.height-b.offsetHeight)/2,innerHeight-b.offsetHeight)+'px','important')})}).observe(document.body,{attributes:true,attributeFilter:['class']});
