// 8ゲームを、出せる手を順に選ぶ自動の打ち手で「局の終わり」まで遊ばせる。止まり・外に出るボタンの画面を撮る
// 使い方: node test/play.cjs <基のURL（末尾 /）> <上限秒> <ゲームをコンマで> <chromium|webkit> <出力フォルダ>。R=n で n 局まで（hub-automate の play5.js を写した）
// playwright は %LOCALAPPDATA%\minna-pw（別の場所なら PW=そのフォルダ）
const pw = require('module').createRequire((process.env.PW || (process.env.LOCALAPPDATA + '/minna-pw')).replace(/[\/]?$/, '/') + 'x.js')('playwright');
const [base, secs = 180, gl = 'ddz,daifugo,poker,blackjack,sichuan,riichi,hanafuda,matgo', bn = 'chromium', out = '.'] = process.argv.slice(2);
const SIZES = [[375, 667], [844, 390]];
const NAVI = '^‹$|^≡$|名前・テーマ|成績|オンライン|ロビー|最初から|ルール|配り直す|CPU|ほかのゲーム|閉じて対局|クラシック|ローズ|ノワール|点数を0|残り札|場を見る|やめる';
const END = '次の局|次の対局|次の月|次のハンド|次のラウンド|次のゲーム|次の半荘|もう一度|次へ';
(async () => {
  const b = await pw[bn].launch();
  for (const g of gl.split(',')) for (const [w, h] of SIZES) {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: true })).newPage();
    await p.route(u => u.pathname.endsWith('/' + g + '.html'), async rt => { const rs = await rt.fetch(); const tx = (await rs.text()).replace('//LOGIC-END', 'globalThis.__st=()=>{try{return{phase:S.phase,turn:S.turn}}catch(e){return null}};//LOGIC-END'); await rt.fulfill({ response: rs, body: tx }); });
    const errs = []; p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
    await p.goto(base + g + '.html', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1500);
    await p.evaluate(() => { const s = [...document.querySelectorAll('button')].find(x => /1人で/.test(x.textContent)); s && s.click(); });
    let last = '', still = 0, stuck = 0, rounds = 0, offShot = 0, i = 0; const shots = [];
    const t0 = Date.now();
    while (Date.now() - t0 < secs * 1000 && rounds < (+process.env.R || 1)) {
      let r; try {
        r = await p.evaluate(([NV, EN, i, still, chk]) => {
          const vis = e => e.offsetParent && !e.closest('dialog:not([open])') && !e.closest('details:not([open]) > :not(summary)') && (!e.checkVisibility || e.checkVisibility());
          const nm = x => x.textContent.trim();
          const all = [...document.querySelectorAll('button')].filter(x => vis(x) && !x.disabled);
          const scr = x => { for (let a = x.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowY + getComputedStyle(a).overflowX; if (/auto|scroll/.test(o) && (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1)) return 1 } return 0 };
          const off = all.filter(x => { const q = x.getBoundingClientRect(); return !scr(x) && (q.right > innerWidth + 1 || q.bottom > innerHeight + 1); }).filter(x => !new RegExp(NV).test(nm(x))).map(x => nm(x).slice(0, 10));
          const bs = all.filter(x => !new RegExp(NV).test(nm(x)));
          const f = re => bs.find(x => re.test(nm(x)));
          const st = window.__st ? window.__st() : 'no-hook';
          let k, end = 0;
          if ((k = f(new RegExp('^(' + EN + ')')))) end = 1;
          else if (still >= 5 && bs.length) k = bs[i % bs.length];
          else k = f(/^(ツモ|ロン|アガ|あがる|地主になる|結果に戻る|配る|ベット)/) || f(/^ヒント/) || f(/^出す$/) || document.querySelector('.can,.hl,.tl.up,.pick') || f(/^(スキップ|パス|見送|しない|スタンド|チェック|コール|勝負|ストップ)/);
          if (!k) { const hand = [...document.querySelectorAll('#hand .cd,#hand .tl,.row:last-of-type .cd,#me .cd')]; k = hand.length ? hand[i % hand.length] : bs[0]; }
          if (!(chk && off.length)) k && k.click();
          return { t: document.body.innerText.slice(0, 4000), off, st, end };
        }, [NAVI, END, i++, still, offShot < 1]);
      } catch (e) { await p.waitForTimeout(500); continue; }
      if (r.end) rounds++;
      if (r.off.length && offShot < 1 && (await p.waitForTimeout(1500), r.off = await p.evaluate(() => { const vis = e => e.offsetParent && !e.closest('dialog:not([open])') && !e.closest('details:not([open]) > :not(summary)') && (!e.checkVisibility || e.checkVisibility()); const scr = x => { for (let a = x.parentElement; a; a = a.parentElement) { const o = getComputedStyle(a).overflowY + getComputedStyle(a).overflowX; if (/auto|scroll/.test(o) && (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1)) return 1 } return 0 }; return [...document.querySelectorAll('button')].filter(x => vis(x) && !x.disabled && !scr(x)).filter(x => { const q = x.getBoundingClientRect(); return q.right > innerWidth + 1 || q.bottom > innerHeight + 1 }).map(x => x.textContent.trim().slice(0, 10) + '@' + Math.round(x.getBoundingClientRect().top) + ',' + Math.round(x.getBoundingClientRect().left)) }).catch(() => []), r.st = await p.evaluate(() => globalThis.__st && __st()).catch(() => null), r.off.length)) { offShot++; const f = `${out}/${bn}-${g}-${w}x${h}-off.png`; await p.screenshot({ path: f }); shots.push({ off: r.off, st: r.st, f }); }
      if (r.t == last) { if (++still == 20) { stuck++; const f = `${out}/${bn}-${g}-${w}x${h}-stuck${stuck}.png`; await p.screenshot({ path: f }); shots.push({ stuck: 1, st: r.st, f, txt: r.t.replace(/\n/g, ' ').slice(-120) }); } } else still = 0;
      last = r.t; await p.waitForTimeout(300);
    }
    console.log(JSON.stringify({ g, size: w + 'x' + h, rounds, sec: Math.round((Date.now() - t0) / 1000), stuck, errors: [...new Set(errs)].slice(0, 3), shots }));
    await p.close();
  }
  await b.close();
})();
