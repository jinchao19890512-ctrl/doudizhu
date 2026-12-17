// 偽の Firebase で待ち合わせを2タブで試す例。Chrome を --mute-audio --remote-debugging-port=9351 で開き、ゲームを 8798 で配信して node test/fake-firebase-2tab.mjs matgo
import fs from 'fs';
const PRE = fs.readFileSync(new URL('./fake-firebase.js', import.meta.url), 'utf8') + ';window.confirm=()=>true;';
const G = process.argv[2] || 'matgo', U = `http://127.0.0.1:8798/${G}.html`;
const mk = async () => { const t = await (await fetch('http://127.0.0.1:9351/json/new?about:blank', { method: 'PUT' })).json(); const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const w = {}; ws.onmessage = m => { const d = JSON.parse(m.data); if (w[d.id]) { w[d.id](d); delete w[d.id] } }; const call = (method, params = {}) => new Promise(r => { const i = ++id; w[i] = r; ws.send(JSON.stringify({ id: i, method, params })) }); await call('Page.enable'); await call('Page.addScriptToEvaluateOnNewDocument', { source: PRE }); await call('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 1, mobile: true }); const ev = async e => { await call('Page.bringToFront'); const r = await call('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.result?.result?.value ?? r.result?.exceptionDetails?.exception?.description }; return { t, call, ev } };
const sl = ms => new Promise(r => setTimeout(r, ms));
const st = x => x.ev(`(()=>{const q=s=>document.querySelector(s);return {fake:!!window.FAKEFB,wait:!q('.ent-wait').hidden&&q('.ent-wait').innerText.replace(/\s+/g,' / '),lob:q('#lob').textContent,dlb:q('#dlb').open,tb:[...document.querySelectorAll('#tbs [data-t]')].map(b=>b.textContent).join(' | ')}})()`);
const A = await mk(); await A.call('Page.navigate', { url: U }); await sl(1500);
await A.ev(`localStorage.removeItem('FAKEFB');localStorage.removeItem('FAKEFB-od');window.FAKEFB&&FAKEFB.clear();1`);
await A.call('Page.navigate', { url: U }); await sl(3000);
const B = await mk(); await B.call('Page.navigate', { url: U }); await sl(3000);
const out = {};
// 1) A 待つ → 今すぐ CPU と始める
await A.ev(`document.querySelector('#nmi').value='試しA';document.querySelector('#tbs [data-t="1"]').click();1`); await sl(1500);
out.A1 = await st(A);
await A.ev(`document.querySelector('.ent-wb .go').click();1`); await sl(3000);
out.A2 = await st(A); out.db1 = await A.ev(`JSON.stringify(FAKEFB.dump()).slice(0,400)`);
// 2) B は1人で遊ぶ途中から、卓2で待つ → 待つ間1人で遊ぶ → A がもう1つの卓2に来る → B も卓に着く
await B.ev(`document.querySelector('#nmi').value='試しB';document.querySelector('#tbs [data-t="2"]').click();1`); await sl(1500);
out.B1 = await st(B);
await B.ev(`[...document.querySelectorAll('.ent-wb button')].find(x=>x.textContent.includes('1人')).click();1`); await sl(2000);
out.B2 = await st(B);
await A.ev(`(async()=>{document.querySelector('#lob').click();await new Promise(r=>setTimeout(r,400));const b=[...document.querySelectorAll('#tbs [data-t="2"]')][0];b.click();return 1})()`); await sl(4000);
out.A3 = await st(A); out.B3 = await st(B);
out.db2 = await A.ev(`JSON.stringify(FAKEFB.dump()).slice(0,600)`);
console.log(JSON.stringify(out, null, 1));
for (const x of [A, B]) await fetch('http://127.0.0.1:9351/json/close/' + x.t.id);
process.exit(0);
