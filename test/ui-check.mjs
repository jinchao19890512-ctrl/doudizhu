// 画面の使い方の自動点検（8ゲーム×4つの大きさ）。はみ出し・重なり・44px 未満の押す所を数える。0件でないと公開しない（12-16 指示役）
// 使い方：Chrome を --headless=new --mute-audio --remote-debugging-port=9351 で開き（別のポートなら CDP=そのポート）、python test/serve.py 8798 . でリポジトリの直下を配信して
//   node test/ui-check.mjs [配信の URL（既定 http://127.0.0.1:8798）] [ゲーム名…]
//   Safari の描画で測るときは --webkit（Playwright の WebKit。Chrome は要らない。playwright は %LOCALAPPDATA%\minna-pw に npm i -D playwright、別の場所なら PW=そのフォルダ）
// 本番の Firebase には書かない（test/fake-firebase.js を先に入れる）。確かめの窓は自動で「はい」
// 見る画面：入口の板／対局中／≡ の中／CPU の強さの板／ルール／成績。結果の板は対局を進める必要があるので別（auto.js）
import fs from 'fs';
const BASE = process.argv[2] && process.argv[2].startsWith('http') ? process.argv[2] : 'http://127.0.0.1:8798';
const WK = process.argv.includes('--webkit');
const GAMES = process.argv.slice(2).filter(a => !a.startsWith('http') && !a.startsWith('--'));
const ALL = ['ddz', 'daifugo', 'poker', 'hanafuda', 'matgo', 'riichi', 'sichuan', 'blackjack'];
const SIZES = [[375, 667], [390, 844], [667, 375], [844, 390], [932, 430]];
const PRE = fs.readFileSync(new URL('./fake-firebase.js', import.meta.url), 'utf8') + ';window.confirm=()=>true;window.alert=()=>{};' + `window.__con=[];for(const k of ['error','warn']){const o=console[k];console[k]=(...a)=>{__con.push(k+':'+a.map(String).join(' ').slice(0,200));return o.apply(console,a)}};addEventListener('error',e=>__con.push('error:'+(e.message||((e.target&&(e.target.src||e.target.href))+' の読み込み失敗'))),true);addEventListener('unhandledrejection',e=>__con.push('reject:'+String(e.reason).slice(0,200)));`; // ページが開けない回の手がかり（指示役）

// ページの中で数える。scope＝開いている dialog（無ければ画面全体）。
const MEASURE = `(()=>{
 const W=innerWidth,H=innerHeight,out=[];
 const vis=e=>{const dt=e.closest('details:not([open])');if(dt&&!(e.matches('summary')&&e.parentElement===dt)&&e!==dt)return null;const r=e.getBoundingClientRect();if(r.width<1||r.height<1)return null;const s=getComputedStyle(e);if(s.visibility=='hidden'||+s.opacity==0)return null;return r};
 const nm=e=>(e.id?'#'+e.id:e.tagName.toLowerCase()+(e.className&&typeof e.className=='string'?'.'+e.className.trim().split(/\\s+/)[0]:''))+'「'+(e.textContent||'').trim().replace(/\\s+/g,' ').slice(0,14)+'」';
 const dl=[...document.querySelectorAll('dialog')].filter(d=>d.open);
 const scope=dl.length?dl[dl.length-1]:document.body,inDlg=!!dl.length;
 // 1) はみ出し：横にスクロールが出る箱、画面の外に出る物
 for(const e of [scope,...scope.querySelectorAll('*')]){const r=vis(e);if(!r)continue;
  const s=getComputedStyle(e);if(e.scrollWidth>e.clientWidth+1&&s.overflowX!='visible'&&(inDlg||e===scope))out.push(['はみ出し',nm(e),'中身の幅 '+e.scrollWidth+' > '+e.clientWidth]);
  if((e.matches('button,input,select,label,h1,h2,h3,p,span,b,dt,dd,li,summary')||e===scope)&&(r.right>W+1||r.left<-1||(inDlg&&r.bottom>H+1&&e===scope)))out.push(['画面の外',nm(e),'左'+Math.round(r.left)+' 右'+Math.round(r.right)+' / 幅'+W]);}
 // 2) 押す所の大きさ（dialog の中と上の列。対局中の札は除く）
 const btns=[...(inDlg?scope:document).querySelectorAll('button,select,input:not([type=hidden]),summary,[role=button]')].filter(b=>vis(b)&&(inDlg||b.closest('#top,.ent-fx')||b.matches('.ent-fx')||!b.closest('#hand,.hand,.cd')));
 for(const b of btns){const r=vis(b);if(r.width<43.5||r.height<43.5)out.push(['44px未満',nm(b),Math.round(r.width)+'×'+Math.round(r.height)])}
 // 3) 重なり：押す所どうし、押す所と文字（dialog の中・上の列）。親子は除く
 const txt=inDlg?[...scope.querySelectorAll('*')].filter(e=>[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim())&&vis(e)&&!e.closest('button')):[];
 const items=[...btns,...txt];
 for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j];if(a.contains(b)||b.contains(a))continue;
  let best=null;for(const p of a.getClientRects())for(const q of b.getClientRects()){const x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(x>2&&y>2&&(!best||x*y>best[0]*best[1]))best=[x,y]} // 行ごとの箱で比べる（2行に渡る文字の外枠どうしは重なって見えるだけ）
  if(best)out.push(['重なり',nm(a)+' と '+nm(b),Math.round(best[0])+'×'+Math.round(best[1])])}
 if(!inDlg){const fl=[...document.querySelectorAll('body *')].filter(e=>{const s=getComputedStyle(e);return /absolute|fixed/.test(s.position)&&vis(e)&&e.offsetWidth>=60&&e.offsetHeight>=24&&(s.backgroundColor!='rgba(0, 0, 0, 0)'||s.backgroundImage!='none')&&!e.closest('#hand,.hand,.cd,.tl,dialog,#res')&&e.id!='felt'});
  for(let i=0;i<fl.length;i++)for(let j=i+1;j<fl.length;j++){const a=fl[i],b=fl[j];if(a.contains(b)||b.contains(a))continue;const p=vis(a),q=vis(b),x=Math.min(p.right,q.right)-Math.max(p.left,q.left),y=Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top);if(x>4&&y>4)out.push(['板の重なり',nm(a)+' と '+nm(b),Math.round(x)+'×'+Math.round(y)])}} // 浮いた板（背景あり）どうし。大富豪の #xb と #info のような形
 return out})()`;

const sl = ms => new Promise(r => setTimeout(r, ms));
async function tabWebkit() { // 中身は tab() と同じ呼び方（call は大きさと移動だけ）
  const { createRequire } = await import('module'); const req = createRequire((process.env.PW || (process.env.LOCALAPPDATA + '/minna-pw')).replace(/[\/]?$/, '/') + 'x.js');
  const { webkit } = req('playwright'); const br = await webkit.launch();
  const cx = await br.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  await cx.addInitScript(PRE + ';window.AudioContext=window.AudioContext||window.webkitAudioContext||function(){return{state:"running",resume(){return Promise.resolve()},createGain(){return{gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}},createOscillator(){return{frequency:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}}},currentTime:0,destination:{}}};'); // Windows の WebKit には AudioContext が無い（hub-automate）
  await cx.addInitScript(`{const A=window.AudioContext||window.webkitAudioContext;if(A&&A.prototype){Object.defineProperty(A.prototype,'destination',{get(){return this._mute||(this._mute=this.createGain())}})}HTMLMediaElement.prototype.play=function(){return Promise.resolve()}}`); // 音を PC のスピーカーで鳴らさない（本人 12-17：試しの音が流れていた）
  const pg = await cx.newPage(); pg.on('dialog', d => d.accept().catch(() => {})); pg.setDefaultTimeout(30000);
  const call = async (m, p) => { if (m == 'Emulation.setDeviceMetricsOverride') await pg.setViewportSize({ width: p.width, height: p.height }); else if (m == 'Page.navigate') await pg.goto(p.url, { waitUntil: 'commit' }).catch(() => {}); return {} };
  const ev = e => Promise.race([pg.evaluate(e).catch(x => ({ err: String(x.message || x).slice(0, 120) })), sl(30000).then(() => ({ err: '30秒で返らない（ページが止まった）' }))]);
  return { call, ev, close: () => br.close() };
}
async function tab() {
  const t = await (await fetch('http://127.0.0.1:' + (process.env.CDP || 9351) + '/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const w = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method == 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: 9e6, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); if (w[d.id]) { w[d.id](d); delete w[d.id] } };
  ws.onclose = () => { console.error('Chrome との接続が切れた（タブが落ちた・Chrome が止まった）。ここまでの件数は出せない'); process.exit(2) };
  // 30秒で返事が無ければ誤りとして返す（確かめの窓などでページが止まると、待ったまま node が黙って終わっていた。大富豪の担当の報告）
  const call = (method, params = {}) => new Promise(r => { const i = ++id; const to = setTimeout(() => { delete w[i]; r({ result: { exceptionDetails: { text: method + ' が30秒で返らない（ページが止まった）' } } }) }, 30000); w[i] = d => { clearTimeout(to); r(d) }; ws.send(JSON.stringify({ id: i, method, params })) });
  await call('Page.enable'); await call('Network.enable'); await call('Network.setCacheDisabled', { cacheDisabled: true }); await call('Page.addScriptToEvaluateOnNewDocument', { source: PRE }); // キャッシュ無効：古い lobby.js を測らない
  const ev = async e => { const r = await call('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) return { err: (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text || '').slice(0, 120) }; return r.result?.result?.value };
  return { t, call, ev, close: () => fetch('http://127.0.0.1:' + (process.env.CDP || 9351) + '/json/close/' + t.id) };
}
const T = WK ? await tabWebkit() : await tab(); let total = 0; const rows = [], seen = {}; // seen：場面ごとに測れた大きさの数（開けなかった場面は0のまま・「開けない」行が出る）
for (const g of (GAMES.length ? GAMES : ALL)) for (const [w, h] of SIZES) {
  await T.call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await T.call('Page.navigate', { url: `${BASE}/${g}.html` }); await sl(1800);
  await T.ev(`localStorage.clear();window.FAKEFB&&FAKEFB.clear();1`); // 前の回の対局の保存も消す（終わった局を「続ける」と、対局中に結果の板が出ていて数えを誤る）
  await T.call('Page.navigate', { url: `${BASE}/${g}.html` }); await sl(1800);
  for (let i = 0; i < 100 && !(await T.ev(`!!document.querySelector('.ent-head')`)); i++) await sl(200); // lobby.js が板を作り終えるまで待つ
  // ページが開けない回（WebKit で10回に1回、#hm も #rules も無く、点検の式が「firebase 未定義」など誤った5件に化けた：ポーカー担当）：1回開き直し、それでも無ければ1件にまとめ、その回の console・読み込みの記録を残す（指示役）
  if (!(await T.ev(`!!document.querySelector('#hm')`))) { await T.call('Page.navigate', { url: `${BASE}/${g}.html` }); await sl(1800); for (let i = 0; i < 100 && !(await T.ev(`!!document.querySelector('#hm')`)); i++) await sl(200);
    if (!(await T.ev(`!!document.querySelector('#hm')`))) { const why = await T.ev(`JSON.stringify({url:location.href,rs:document.readyState,fb:typeof window.firebase,con:(window.__con||[]).slice(-10),res:performance.getEntriesByType('resource').map(e=>e.name.split('/').pop()+':'+Math.round(e.duration)+'ms'+(e.responseStatus?'/'+e.responseStatus:'')).slice(-15)})`);
      rows.push([g, w + '×' + h, '読み込み', 'ページが開けない', (typeof why == 'string' ? why : JSON.stringify(why)).slice(0, 900), '']); total++; continue } }
  const shot = async st => { let r = await T.ev(MEASURE); if (!Array.isArray(r)) r = [['測れない', r && r.err || '結果なし', '']]; seen[g + ' ' + st] = (seen[g + ' ' + st] || 0) + 1; for (const x of r) rows.push([g, w + '×' + h, st, ...x]); total += r.length };
  const q = s => `document.querySelector(${JSON.stringify(s)})`;
  await shot('入口の板');
  await T.ev(`(()=>{const c=${q('.ent-1>.ent-go')};if(c)c.click();else{const s=${q('#solo')};s&&s.click()}return 1})()`); await sl(2500);
  await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>{if(d.id!='dlb')return;d.close()});1`);
  await shot('対局中');
  // 対局中に結果の板（.hub-bd・#res）が見えていたら1件。中身の無い空の板は上の数え方に掛からない（四川の横で空の黄色い帯が出ていた：指示役）
  { const vb = () => T.ev(`[...document.querySelectorAll('#res,.hub-bd')].filter(e=>{const s=getComputedStyle(e),b=e.getBoundingClientRect();return !e.hidden&&s.display!='none'&&s.visibility!='hidden'&&+s.opacity>0&&b.height>0&&b.width>0}).map(e=>(e.id?'#'+e.id:'.'+e.className)+' '+Math.round(e.getBoundingClientRect().width)+'×'+Math.round(e.getBoundingClientRect().height))`);
    let r = await vb();
    // 配った時点で局が終わる役（花札の手四・くっつき、マッコの총통）は本物の結果の板。1回だけ始め直して、まだ出ていれば数える（花札担当）
    if (Array.isArray(r) && r.length) { await T.ev(`localStorage.clear();window.FAKEFB&&FAKEFB.clear();1`); await T.call('Page.navigate', { url: `${BASE}/${g}.html` }); await sl(1800);
      for (let i = 0; i < 100 && !(await T.ev(`!!document.querySelector('.ent-head')`)); i++) await sl(200);
      await T.ev(`(()=>{const c=${q('.ent-1>.ent-go')};if(c)c.click();else{const s=${q('#solo')};s&&s.click()}return 1})()`); await sl(2500);
      await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>{if(d.id!='dlb')return;d.close()});1`); r = await vb() }
    if (Array.isArray(r)) for (const x of r) { rows.push([g, w + '×' + h, '対局中', '結果の板が出ている', x, '']); total++ } }
  // 名札の角の印（.cp の CPU・.role の身分）と、その名札の外の文字・押す所との間が 4px 未満なら1件（日本麻雀の上の席で「CPU」と隣の「親」が1語に読めた：見直し役）
  const nameMarks = async st => { const r = await T.ev(`(()=>{const out=[],vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!='hidden'&&+s.opacity>0?r:null},nm=e=>(e.id?'#'+e.id:'.'+((e.className&&typeof e.className=='string')?e.className.trim().split(/\s+/)[0]:e.tagName.toLowerCase()))+'「'+(e.textContent||'').trim().slice(0,8)+'」';
    const marks=[...document.querySelectorAll('.hub-nt .cp,.hub-nt .role')].filter(vis);
    const others=[...document.querySelectorAll('body *')].filter(e=>!e.closest('dialog,#rot,.bub,.ent-why')&&vis(e)&&(e.matches('button,.cp,.role')||[...e.childNodes].some(n=>n.nodeType==3&&n.textContent.trim())));
    for(const m of marks){const a=vis(m),nt=m.closest('.hub-nt');for(const o of others){if(nt.contains(o)||o.contains(nt))continue;const b=vis(o),gap=Math.max(b.left-a.right,a.left-b.right,b.top-a.bottom,a.top-b.bottom);if(gap<4&&!(o.matches('.hub-nt .cp,.hub-nt .role')&&marks.indexOf(o)<marks.indexOf(m)))out.push(nm(m)+' と '+nm(o)+' '+Math.round(gap)+'px')}}
    for(const m of marks){if(!m.matches('.role'))continue;const av=m.closest('.hub-nt').querySelector('.av'),b=av&&vis(av),a=vis(m);if(!b)continue;const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>0&&y>0)out.push(nm(m)+' が自分の丸に '+Math.round(x)+'×'+Math.round(y)+'px かかる')} // 身分の札が丸の角にかかる（四川・日本麻雀：指示役）
    return [...new Set(out)]})()`);
    if (Array.isArray(r)) for (const x of r) { rows.push([g, w + '×' + h, st, '名札の印が隣の文字に近い', x, '']); total++ } };
  // 名札（丸・点を含む全体）が手札（#hand・#my の中の札）や押す所に重なれば1件。配った直後＝手札がいちばん多い時に測る（本人の iPhone 横の花札で、自分の名札が手札の右の2枚に重なっていた：指示役）
  const nameHand = async st => { const r = await T.ev(`(()=>{const out=[],vis=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!='hidden'&&+s.opacity>0?r:null},nm=e=>(e.id?'#'+e.id:'.'+((e.className&&typeof e.className=='string'?e.className.trim().split(/ +/)[0]:e.tagName.toLowerCase())))+'「'+(e.textContent||'').trim().slice(0,8)+'」';
    const tags=[...document.querySelectorAll('.hub-nt')].filter(vis);const R=r=>Math.round(r.left)+','+Math.round(r.top)+'〜'+Math.round(r.right)+','+Math.round(r.bottom);
    const cards=[...document.querySelectorAll('#hand *,#my *')].filter(e=>{const r=vis(e);return r&&r.width>=20&&r.height>=20&&r.width<200&&!e.closest('.hub-nt')});
    const btns=[...document.querySelectorAll('button')].filter(b=>vis(b)&&!b.closest('dialog,.hub-nt,#rot')&&!b.closest('#hand,#my'));
    for(const t of tags){const a=vis(t),seen=new Set();for(const o of [...cards,...btns]){if(t.contains(o)||o.contains(t))continue;const b=vis(o),x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>2&&y>2){const k=(o.matches('button')?'押す所 ':'手札 ')+nm(o);if(!seen.has(k)){seen.add(k);out.push(nm(t)+' と '+k+' '+Math.round(x)+'×'+Math.round(y)+'px'+' ［名札 '+R(a)+'／相手 '+R(b)+'／手札の段の top '+[...new Set(cards.filter(c=>c.parentElement&&c.parentElement.closest('#hand,#my')).map(c=>Math.round(vis(c).top)))].join(',')+'／絵の読み込み '+[...document.images].filter(i=>i.closest('#hand,#my')).filter(i=>!i.complete).length+'枚まだ］')}}}}
    return out})()`); // 重なった時の位置と手札の段・絵の読み込み（四川担当：絵の読み込み前に手札が2段に折れる見込み）
    if (Array.isArray(r)) for (const x of r) { rows.push([g, w + '×' + h, st, '名札が手札・押す所に重なる', x, '']); total++ } };
  await nameHand('対局中（配った直後）');
  await nameMarks('対局中');
  // ポーカー：CPU が賭けてチップ（.am）が出た後でも測る（始めた直後はチップが無く、CPU の印×チップを見落とした：指示役）
  if (g == 'poker') { for (let i = 0; i < 40 && !(await T.ev(`[...document.querySelectorAll('.am')].some(e=>e.getBoundingClientRect().width>0&&/[0-9]/.test(e.textContent))`)); i++) await sl(200); await nameMarks('対局中（賭けた後）') }
  for (const [st, open] of [['≡の中', `${q('#hm')}.click()`], ['CPUの強さ', `firebase.database().ref('prof/${g}').set(null);${q('#lvb')}.click()`], ['CPUの強さ（人まね3人・長い名前）', `firebase.database().ref('prof/${g}').set({k1:{nm:'ともだちのたろう',n:999,m:[1,1,1,1],x:0},k2:{nm:'ミキ',n:999,m:[1,1,1,1],x:0},k3:{nm:'きん',n:999,m:[1,1,1,1],x:0}});${q('#lvb')}.click()`], ['ルール', `${q('#rules')}.click()`], ['成績', `(document.getElementById('rank')||{click(){}}).click()`]]) {
    if (open.includes('firebase')) for (let i = 0; i < 100 && !(await T.ev(`typeof (window.firebase||{}).database=='function'`)); i++) await sl(200); // 配信が遅いと firebase がまだ揃っていない
    let oe, any = false;
    for (let k = 0; k < 2 && !any; k++) { // 1回目で開かなければ 1.5秒おいてもう1回（配信が遅い時の取りこぼし）
      if (k) await sl(1500);
      oe = await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());${open};1`); await sl(600);
      any = await T.ev(`[...document.querySelectorAll('dialog')].some(d=>d.open)`);
    }
    if (oe && oe.err) rows.push([g, w + '×' + h, st, '開く式の誤り', oe.err, '']);
    if (any) await shot(st); else { rows.push([g, w + '×' + h, st, '開けない', '', '']); total++ }
  }
  await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());1`);
}
// 結果の板（#res。BJ は毎ハンドの結果の板を出さない作り＝指示役の決め）：375×667 で1局を自動で進めて出し、そのまま5つの大きさで測る。続けて「場を見る」→「結果に戻る」も測る
const AUTO = fs.readFileSync(new URL('./auto-play.js', import.meta.url), 'utf8');
for (const g of (GAMES.length ? GAMES : ALL).filter(g => g != 'blackjack')) {
  await T.call('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 1, mobile: true });
  await T.call('Page.navigate', { url: `${BASE}/${g}.html` }); await sl(1800);
  // 入口の板ができ、「1人で始める」が押せるまで待つ（絵の読み込み中は disabled で、押しても板が開いたまま＝CPU の番から止まる：花札・マッコの担当）
  for (let k = 0; k < 3 && (await T.ev(`!!document.querySelector('#dlb')?.open||!document.querySelector('.ent-1>.ent-go')`)); k++) {
    for (let i = 0; i < 150 && !(await T.ev(`(c=>!!c&&!c.disabled)(document.querySelector('.ent-1>.ent-go'))`)); i++) await sl(200);
    await T.ev(`(()=>{const c=document.querySelector('.ent-1>.ent-go');c&&c.click();return 1})()`); await sl(1500);
  }
  await T.ev(AUTO);
  let ok = false; for (let i = 0; i < 240 && !ok; i++) { await sl(2000); ok = await T.ev(`(window.__log||[]).slice(-1)[0]`); if (ok != 'RES' && ok != 'HAND') ok = false }
  if (!ok) { const why = await T.ev(`JSON.stringify({log:(window.__log||[]).slice(-20),btn:[...document.querySelectorAll('button')].filter(b=>b.checkVisibility()&&!b.disabled).map(b=>(b.textContent.trim()||b.getAttribute('aria-label')||'').slice(0,8)).slice(0,14),ms:((document.getElementById('ms')||document.getElementById('msg')||{}).textContent||'').trim().slice(0,60)})`).catch(() => ''); rows.push([g, '375×667', '結果の板', '開けない', '8分で1局が終わらない', String(why)]); total++; continue } // 止まった所（最後に押した物・押せるボタン・案内の文）を残す
  if (ok == 'HAND') { // ポーカー：ハンドの終わり（理由の1行とチップ）。約3.5秒で次へ進むので、今の大きさで1回だけ測る
    let r = await T.ev(MEASURE); if (!Array.isArray(r)) r = [['測れない', r && r.err || '結果なし', '']]; seen[g + ' ハンドの終わり'] = 1; for (const x of r) rows.push([g, '375×667', 'ハンドの終わり', ...x]); total += r.length; continue }
  for (let i = 0; i < 25 && (await T.ev(`((document.querySelector('.hub-res,.mj-res')||document.getElementById('res'))?.getAnimations({subtree:true})||[]).some(a=>a.playState!='finished')`)); i++) await sl(200); // 板の出る動きが終わるまで
  await T.ev(`((document.querySelector('.hub-res,.mj-res')||document.getElementById('res'))?.getAnimations({subtree:true})||[]).forEach(a=>{try{a.finish()}catch(e){}});1`); // 裏のタブでは動きが進まないことがあるので、終わりの形にしてから測る（闘地主の 0.85 倍で 37px に見えていた）
  await sl(2500); // 板の出る動き（闘地主は 1.8秒待って縮んだ所から大きくなる）が終わってから測る
  for (const [w, h] of SIZES) {
    await T.call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true }); await sl(600);
    await T.ev(`((document.querySelector('.hub-res,.mj-res')||document.getElementById('res'))?.getAnimations({subtree:true})||[]).forEach(a=>{try{a.finish()}catch(e){}});1`); // 大きさを替えると闘地主は板を描き直し、出る動き（1.8秒待って 0.85 倍から）がまた始まる
    const one = async st => { let r = await T.ev(MEASURE); if (!Array.isArray(r)) r = [['測れない', r && r.err || '結果なし', '']]; seen[g + ' ' + st] = (seen[g + ' ' + st] || 0) + 1; for (const x of r) rows.push([g, w + '×' + h, st, ...x]); total += r.length };
    await T.ev(`(()=>{const r=(document.querySelector('.hub-res,.mj-res')||document.getElementById('res'));r.scrollIntoView&&r.scrollIntoView();return 1})()`);
    // 結果の板は dialog ではないので、板の中だけを測る（MEASURE は dialog が無ければ画面全体）
    await one('結果の板');
    const lay = await T.ev(`(()=>{const q=s=>document.querySelector(s),r=e=>e&&e.getBoundingClientRect(),B=q('.hub-res,.mj-res');if(B)return B.querySelector('.go')?.checkVisibility()?'':'ボタンが無い（次へ）' /* 共通の結果（HUB.result・MJ.result）：次へ .go が要る。並びは部品が決める */;const t=r(q('#res .ent-top')),n=r([q('#res #rn'),q('#res #rf')].find(e=>e&&e.checkVisibility())) /* 大富豪の4ゲーム目は「次へ」の代わりに「最終結果へ」#rf（統合役） */,v=r(q('#res #rv'));return !t||!n||!v?'ボタンが無い '+[!!t,!!n,!!v]:(t.left<n.left&&(v.top>=n.bottom-1||v.left>=n.right-1)?'':'並びが違う（やめる左・次右・場を見る下か右）') /* 場を見るは次の下、または右（ポーカーの横は板を1行：指示役 12-17） */})()`);
    if (lay) { rows.push([g, w + '×' + h, '結果の板', '並び', lay, '']); total++ }
    await T.ev(`document.querySelector('.hub-res .lk,.mj-res .lk,#res #rv')?.click();1`); await sl(700);
    await one('場を見る中');
    const bk = await T.ev(`(()=>{const b=[...document.querySelectorAll('.ent-back,.hub-res-back,.mj-res-back')].find(b=>!b.hidden&&b.offsetHeight);return !!b&&b.offsetHeight>=44 /* 隠れた .ent-back が先にあっても、見えている方を見る */})()`);
    if (!bk) { rows.push([g, w + '×' + h, '場を見る中', '「結果に戻る」が無い', '', '']); total++ }
    await T.ev(`([...document.querySelectorAll('.ent-back,.hub-res-back,.mj-res-back')].find(b=>!b.hidden&&b.offsetHeight)||{click(){}}).click();1`); await sl(700);
    if (!await T.ev(`!(document.querySelector('.hub-res,.mj-res')||document.getElementById('res')).hidden`)) { rows.push([g, w + '×' + h, '結果に戻る', '結果の板が戻らない', '', '']); total++ }
  }
}
// BJ：めったに出ない場面は札を仕込んで出す（操作が5つ並ぶスプリットできる手で 💡 がヒットにかかったのを見逃した：指示役 12-17）
// 自分 8・8 対ディーラー A → 保険 → スプリットできる手 → スプリット後。自分 A・K 対 A → BJ の保険（イーブンマネー）
if ((GAMES.length ? GAMES : ALL).includes('blackjack')) for (const [w, h] of SIZES) for (const [me, cpu, up, hole, steps] of [[[8, 8], [10, 9], 11, 9, ['BJ 保険', 'BJ スプリットできる手', 'BJ スプリット後']], [[11, 10], [10, 9], 11, 9, ['BJ の BJ 保険']]]) {
  await T.call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await T.call('Page.navigate', { url: `${BASE}/blackjack.html` }); await sl(1000);
  await T.ev(`localStorage.clear();window.FAKEFB&&FAKEFB.clear();1`); // 前の場面のハンドの続きから始まらないよう（偽 DB は IndexedDB にも木があるので FAKEFB.clear も）
  await T.call('Page.navigate', { url: `${BASE}/blackjack.html` }); await sl(1800);
  for (let i = 0; i < 100 && !(await T.ev(`(c=>!!c&&!c.disabled)(document.querySelector('.ent-1>.ent-go'))`)); i++) await sl(200);
  await T.ev(`document.querySelector('.ent-1>.ent-go').click();1`); await sl(1500);
  const rig = await T.ev(`(()=>{const {S,ME,val}=window.__bj;const ps=S.act.map((a,i)=>a?i:-1).filter(i=>i>=0),mi=ps.indexOf(ME);const seq=[...ps.map((p,i)=>i==mi?${me[0]}:${cpu[0]}),${up},...ps.map((p,i)=>i==mi?${me[1]}:${cpu[1]}),${hole},3,10,2,10,10,10,10];const pick=x=>{const i=S.shoe.findIndex(c=>val(c)==x);return S.shoe.splice(i,1)[0]};const cs=seq.map(pick);S.shoe.push(...cs.reverse());document.querySelector('#bdeal').click();return 1})()`);
  const vis = s => `(e=>!!e&&e.checkVisibility())(document.querySelector('${s}'))`;
  const wait = async s => { for (let i = 0; i < 60; i++) { if (await T.ev(vis(s))) { await sl(800); return true } await sl(200) } return false };
  const one = async st => { let r = await T.ev(MEASURE); if (!Array.isArray(r)) r = [['測れない', r && r.err || '結果なし', '']]; seen[st] = (seen[st] || 0) + 1; for (const x of r) rows.push(['blackjack', w + '×' + h, st, ...x]); total += r.length };
  const need = [['#iy', null], ['[data-a=p]', '#in'], ['[data-a=s]', '[data-a=p]']];
  for (let k = 0; k < steps.length; k++) {
    if (need[k][1]) await T.ev(`document.querySelector('${need[k][1]}').click();1`);
    if (rig && rig.err || !(await wait(need[k][0]))) { rows.push(['blackjack', w + '×' + h, steps[k], '開けない', rig && rig.err || need[k][0] + ' が出ない', '']); total++; break }
    await one(steps[k]);
  }
}
await T.close();
const by = {}; for (const r of rows) { const k = r[0] + ' ' + r[3]; by[k] = (by[k] || 0) + 1 }
for (const r of rows) console.log(r.join('\t'));
console.log('\n件数（ゲーム・種類）:', JSON.stringify(by));
console.log('測った場面（大きさの数）:', JSON.stringify(seen));
console.log('合計', total, total ? '→ 公開しない' : '→ 0件');
process.exit(total ? 1 : 0);
