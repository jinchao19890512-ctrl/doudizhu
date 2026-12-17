// 8ゲームを、出せる手を順に選ぶ自動の打ち手で「局の終わり」まで遊ばせる。止まり・外に出るボタンの画面を撮る
// 使い方: node play4.js <基のURL> <上限秒> <ゲームをコンマで> <chromium|webkit> <出力フォルダ>
// playwright は %LOCALAPPDATA%\minna-pw（別の場所なら PW=そのフォルダ）
const pw = require('module').createRequire((process.env.PW || (process.env.LOCALAPPDATA + '/minna-pw')).replace(/[\/]?$/, '/') + 'x.js')('playwright');
const [base, secs = 180, gl = 'ddz,daifugo,poker,blackjack,sichuan,riichi,hanafuda,matgo', bn = 'chromium', out = '.'] = process.argv.slice(2);
const SIZES = [[375, 667], [844, 390]];
const NAVI = '1人で|補助|自動和了|鳴きなし|ツモ切り|^‹$|^≡$|名前・テーマ|成績|オンライン|ロビー|最初から|ルール|配り直す|CPU|ほかのゲーム|閉じて対局|クラシック|ローズ|ノワール|点数を0|残り札|場を見る|やめる';
const END = '配る|次の局|次の対局|次の月|次のハンド|次のラウンド|次のゲーム|次の半荘|もう一度|次へ';
let blocked = 0, blockedWs = 0, wsLeak = 0;
(async () => {
  const b = await pw[bn].launch(bn == 'chromium' ? { args: ['--mute-audio'] } : {}); // 音を出さない（本人 12-17）
  for (const g of gl.split(',')) for (const [w, h] of SIZES) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true }); await ctx.route(/firebaseio.com|firebasedatabase.app|googleapis.com|identitytoolkit|securetoken/, rt => { blocked++; return rt.abort(); }); if (ctx.routeWebSocket) await ctx.routeWebSocket(/firebaseio.com|firebasedatabase.app|googleapis.com/, ws => { blockedWs++; ws.close(); }); const p = await ctx.newPage(); p.on("websocket", w => { if (!/firebaseio|firebasedatabase|googleapis/.test(w.url())) return; wsLeak++; });
    await p.route(u => u.pathname.endsWith('/' + g + '.html'), async rt => { const rs = await rt.fetch(); const tx = (await rs.text()).replace('//LOGIC-END', 'globalThis.__st=()=>{try{return{phase:S.phase,turn:S.turn,me:typeof ME=="undefined"?0:ME,st:S.st,cl:S.cl==null?null:1}}catch(e){return null}};//LOGIC-END'); await rt.fulfill({ response: rs, body: tx }); });
    const errs = []; p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
    await p.goto(base + g + '.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
    for (let t = 0; t < 30; t++) { const ok = await p.evaluate(() => { const s = [...document.querySelectorAll('button')].find(x => /1人で/.test(x.textContent) && !x.disabled && x.checkVisibility()); s && s.click(); return !!s; }).catch(() => 0); if (ok) break; await p.waitForTimeout(500); }
    let rvDone = 0, rvrb = null, offTry = 0, ends = 0, whoN = 0, whoMe = 0, mis0 = 0, misN = 0, misShot = 0, last = '', still = 0, stuck = 0, rounds = 0, offShot = 0, i = 0; const shots = [];
    const t0 = Date.now();
    while (Date.now() - t0 < secs * 1000 && rounds < (+process.env.R || 1)) {
      let r; try {
        r = await p.evaluate(([NV, EN, i, still, chk]) => {
          const vis = e => (e.offsetParent || getComputedStyle(e).position == "fixed") && !e.closest('dialog:not([open])') && !e.closest('details:not([open]) > :not(summary)') && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) && (()=>{let o=1;for(let a=e;a&&a.nodeType==1;a=a.parentElement)o*=+getComputedStyle(a).opacity;return o>0.05})();
          const nm = x => x.textContent.trim();
          const all = [...document.querySelectorAll('button')].filter(x => vis(x) && !x.disabled);
          const scr = x => { for (let a = x.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowY + getComputedStyle(a).overflowX; if (/auto|scroll/.test(o) && (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1)) return 1 } return 0 };
          const off = all.filter(x => { const q = x.getBoundingClientRect(); return !scr(x) && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1); }).filter(x => !new RegExp(NV).test(nm(x))).map(x => nm(x).slice(0, 10));
          const dlg = [...document.querySelectorAll('dialog[open]')].pop(); const bs = all.filter(x => !new RegExp(NV).test(nm(x)) && (!dlg || dlg.contains(x))); if (dlg && !bs.length) { dlg.close(); }
          const f = re => bs.find(x => re.test(nm(x)));
          const st = window.__st ? window.__st() : 'no-hook';
          let k, end = 0;
          if ((k = f(new RegExp('^(' + EN + ')')))) end = 1;
          else if (still >= 5) { const hd = [...document.querySelectorAll('#hand .cd,#hand .tl,#hand .hf,#me .cd')].filter(x => x.offsetParent); k = (i % 2 && hd.length) ? hd[(i >> 1) % hd.length] : (bs[(i >> 1) % (bs.length || 1)] || hd[0]); }
          else k = f(/^(ツモ|ロン|アガ|あがる|地主になる|結果に戻る|配る|ベット|決定)/) || f(/3枚を渡す$|^渡す/) || f(/^おまかせ/) || (i % 2 ? f(/^出す$/) || f(/ヒント/) : f(/ヒント/) || f(/^出す$/)) || (dlg ? null : document.querySelector('.can,.hl,.tl.up,.pick')) || f(/^(スキップ|パス|見送|しない|スタンド|チェック|コール|勝負|ストップ)/);
          if (!k) { const hand = [...document.querySelectorAll('#hand .cd,#hand .tl,.row:last-of-type .cd,#me .cd')]; k = hand.length ? hand[i % hand.length] : bs[0]; }
          if (!(chk && off.length)) k && k.click();
          // 見えている「〇〇の番」だけを読む（.ent-why は .on の時だけ。opacity 0・隠れた物は除く）
          const seen = e => (q => q.width > 0 && q.height > 0 && q.bottom > 0 && q.right > 0 && q.top < innerHeight && q.left < innerWidth)(e.getBoundingClientRect()) && (e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : !!e.offsetParent) && (()=>{let o=1;for(let a=e;a&&a.nodeType==1;a=a.parentElement)o*=+getComputedStyle(a).opacity;return o>0.05})();
          const tl = (() => { const r = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = tw.nextNode())) if (n.textContent.includes('の番') && n.parentElement && !r.includes(n.parentElement)) r.push(n.parentElement); return r })().filter(e => seen(e) && !(e.closest('.ent-why') && !e.closest('.ent-why.on')) && !e.closest('dialog:not([open]),details:not([open])'));
          const wl = tl.length && !dlg ? tl[0].textContent.trim() + ' @' + (e => { const q = e.getBoundingClientRect(); let o = 1; for (let a = e; a && a.nodeType == 1; a = a.parentElement) o *= +getComputedStyle(a).opacity; return e.tagName + '#' + e.id + '.' + e.className + ' ' + [q.left, q.top, q.width, q.height].map(Math.round) + ' op' + o.toFixed(2) + ' par:' + (e.parentElement && (e.parentElement.id || e.parentElement.className)) })(tl[0]) : ''; const wm = wl.match(/(\S+?)の番/); return { t: document.body.innerText.slice(0, 4000), off, st, end, who: wm ? wm[1] : null, wl };
        }, [NAVI, END, i++, still, offShot < 1 && offTry < 3]);
      } catch (e) { await p.waitForTimeout(500); continue; }
      if (process.env.RVRB && r.st && r.st.phase == "over" && !rvDone && await p.locator("button:has-text(\"場を見る\")").first().isVisible().catch(() => 0)) { rvDone = 1; const q = () => p.evaluate(() => { const e = document.getElementById("res"); return { resVis: e ? e.checkVisibility() : null, back: [...document.querySelectorAll("button")].some(b => /結果に戻る/.test(b.textContent) && b.checkVisibility()) }; }); const a = await q(); await p.locator("button:has-text(\"場を見る\")").first().click({ timeout: 5000 }).catch(e => console.log("rv-fail")); await p.waitForTimeout(1500); const b2 = await q(); await p.locator("button:has-text(\"結果に戻る\")").first().click({ timeout: 5000 }).catch(e => console.log("rb-fail")); await p.waitForTimeout(1500); const c = await q(); await p.screenshot({ path: out + "/" + bn + "-" + g + "-" + w + "x" + h + "-rvrb.png" }); rvrb = { before: a, afterRv: b2, afterRb: c }; }
      if (r.end) { ends++; rounds = g == 'blackjack' ? ends - 1 : ends; } if (r.who) { whoN++; if (/あなた/.test(r.who)) whoMe++; }
      { const st = r.st, mine = r.who && /あなた/.test(r.who); const bad = st && typeof st == "object" && st.turn >= 0 && r.who && (mine ? st.turn != st.me : st.turn == st.me); if (bad) { if (!mis0) mis0 = Date.now(); else if (Date.now() - mis0 >= 3000 && mis0 != -1) { misN++; mis0 = -1; if (misShot < 2) { misShot++; const f = `${out}/${bn}-${g}-${w}x${h}-turn${misN}.png`; await p.screenshot({ path: f }); shots.push({ turnMismatch: 1, st, wl: r.wl.slice(0, 80), f }); } } } else mis0 = 0; }
      if (r.off.length && offShot < 1 && offTry < 3 && (offTry++, await p.waitForTimeout(1500), r.off = await p.evaluate(() => { const vis = e => (e.offsetParent || getComputedStyle(e).position == "fixed") && !e.closest('dialog:not([open])') && !e.closest('details:not([open]) > :not(summary)') && (!e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) && (()=>{let o=1;for(let a=e;a&&a.nodeType==1;a=a.parentElement)o*=+getComputedStyle(a).opacity;return o>0.05})(); const scr = x => { for (let a = x.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowY + getComputedStyle(a).overflowX; if (/auto|scroll/.test(o) && (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1)) return 1 } return 0 }; return [...document.querySelectorAll('button')].filter(x => vis(x) && !x.disabled && !scr(x)).filter(x => { const q = x.getBoundingClientRect(); return q.right > innerWidth + 1 || q.bottom > innerHeight + 1 }).map(x => x.textContent.trim().slice(0, 10) + '@' + Math.round(x.getBoundingClientRect().top) + ',' + Math.round(x.getBoundingClientRect().left)) }).catch(() => []), r.st = await p.evaluate(() => globalThis.__st && __st()).catch(() => null), r.off.length)) { offShot++; const f = `${out}/${bn}-${g}-${w}x${h}-off.png`; await p.screenshot({ path: f }); shots.push({ off: r.off, st: r.st, f }); }
      if (r.t == last) { if (++still == 20) { stuck++; const f = `${out}/${bn}-${g}-${w}x${h}-stuck${stuck}.png`; await p.screenshot({ path: f }); shots.push({ stuck: 1, st: r.st, f, txt: r.t.replace(/\n/g, ' ').slice(-120) }); } } else still = 0;
      last = r.t; if (process.env.SNAP && i % 100 == 0) await p.screenshot({ path: out + "/" + bn + "-" + g + "-" + w + "x" + h + "-snap" + i + ".png" }); await p.waitForTimeout(300);
    }
    console.log(JSON.stringify({ g, size: w + 'x' + h, rounds, blocked, blockedWs, wsLeak, rvrb, turnMismatch: misN, turnSeen: whoN + "/" + whoMe, sec: Math.round((Date.now() - t0) / 1000), stuck, errors: [...new Set(errs)].slice(0, 3), shots }));
    await p.close();
  }
  await b.close();
})();
