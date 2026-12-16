// 画面の使い方の自動点検（8ゲーム×4つの大きさ）。はみ出し・重なり・44px 未満の押す所を数える。0件でないと公開しない（12-16 指示役）
// 使い方：Chrome を --headless=new --remote-debugging-port=9351 で開き、リポジトリを配信して
//   node test/ui-check.mjs [配信の URL（既定 http://127.0.0.1:8798）] [ゲーム名…]
// 本番の Firebase には書かない（test/fake-firebase.js を先に入れる）。確かめの窓は自動で「はい」
// 見る画面：入口の板／対局中／≡ の中／CPU の強さの板／ルール／成績。結果の板は対局を進める必要があるので別（auto.js）
import fs from 'fs';
const BASE = process.argv[2] && process.argv[2].startsWith('http') ? process.argv[2] : 'http://127.0.0.1:8798';
const GAMES = process.argv.slice(2).filter(a => !a.startsWith('http'));
const ALL = ['ddz', 'daifugo', 'poker', 'hanafuda', 'matgo', 'riichi', 'sichuan', 'blackjack'];
const SIZES = [[375, 667], [390, 844], [667, 375], [844, 390]];
const PRE = fs.readFileSync(new URL('./fake-firebase.js', import.meta.url), 'utf8') + ';window.confirm=()=>true;window.alert=()=>{};';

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
 return out})()`;

const sl = ms => new Promise(r => setTimeout(r, ms));
async function tab() {
  const t = await (await fetch('http://127.0.0.1:9351/json/new?about:blank', { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const w = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.method == 'Page.javascriptDialogOpening') ws.send(JSON.stringify({ id: 9e6, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); if (w[d.id]) { w[d.id](d); delete w[d.id] } };
  const call = (method, params = {}) => new Promise(r => { const i = ++id; w[i] = r; ws.send(JSON.stringify({ id: i, method, params })) });
  await call('Page.enable'); await call('Page.addScriptToEvaluateOnNewDocument', { source: PRE });
  const ev = async e => { const r = await call('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.result?.value };
  return { t, call, ev, close: () => fetch('http://127.0.0.1:9351/json/close/' + t.id) };
}
const T = await tab(); let total = 0; const rows = [];
for (const g of (GAMES.length ? GAMES : ALL)) for (const [w, h] of SIZES) {
  await T.call('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: true });
  await T.call('Page.navigate', { url: `${BASE}/${g}.html` }); await sl(1800);
  await T.ev(`localStorage.removeItem('FAKEFB');1`);
  const shot = async st => { const r = await T.ev(MEASURE) || []; for (const x of r) rows.push([g, w + '×' + h, st, ...x]); total += r.length };
  const q = s => `document.querySelector(${JSON.stringify(s)})`;
  await shot('入口の板');
  await T.ev(`(()=>{const c=${q('.ent-card')};if(c)c.click();else{const s=${q('#solo')};s&&s.click()}return 1})()`); await sl(2500);
  await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>{if(d.id!='dlb')return;d.close()});1`);
  await shot('対局中');
  for (const [st, open] of [['≡の中', `${q('#hm')}.click()`], ['CPUの強さ', `firebase.database().ref('prof/${g}').set({k1:{nm:'きんたろう',n:999,m:[1,1,1,1],x:0},k2:{nm:'ミキ',n:999,m:[1,1,1,1],x:0}});${q('#lvb')}.click()`], ['ルール', `${q('#rules')}.click()`], ['成績', `(document.getElementById('rank')||{click(){}}).click()`]]) {
    await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());${open};1`); await sl(600);
    const any = await T.ev(`[...document.querySelectorAll('dialog')].some(d=>d.open)`);
    if (any) await shot(st); else rows.push([g, w + '×' + h, st, '開けない', '', '']);
  }
  await T.ev(`document.querySelectorAll('dialog[open]').forEach(d=>d.close());1`);
}
await T.close();
const by = {}; for (const r of rows) { const k = r[0] + ' ' + r[3]; by[k] = (by[k] || 0) + 1 }
for (const r of rows) console.log(r.join('\t'));
console.log('\n件数（ゲーム・種類）:', JSON.stringify(by));
console.log('合計', total, total ? '→ 公開しない' : '→ 0件');
process.exit(total ? 1 : 0);
