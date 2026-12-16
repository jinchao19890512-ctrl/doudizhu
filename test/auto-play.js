// 1局を自動で進める（点検用。test/ui-check.mjs が結果の板を出すのに使う）。#res が出たら止まる。window.__log に押した物を残す
(() => {
  if (window.__auto) return 'already';
  window.__log = [];
  const vis = e => e && e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility != 'hidden';
  const pref = ['ヒント', '出す', 'ロン', 'ツモ', 'あがる', '上がる', 'ストップ', '스톱', '勝負', 'こいこいしない', 'スタンド', 'チェック', 'コール', 'この3枚を渡す', 'おまかせ', '萬', 'パス', 'しない', 'ならない', '奪わない', 'スキップ', 'ない', '次へ', 'OK', '配る'];
  let hintDone = false;
  window.__auto = setInterval(() => {
    const res = document.getElementById('res');
    if (res && !res.hidden && res.offsetParent !== null) { clearInterval(window.__auto); window.__log.push('RES'); return }
    const dl = [...document.querySelectorAll('dialog[open]')].filter(d => d.id != 'dlb');
    const scope = dl.length ? dl : [document];
    const bs = scope.flatMap(s => [...s.querySelectorAll('button')]).filter(vis).filter(b => !/ロビー|最初から|CPU|ルール|残り札|配り直す|クリア|ランキング|閉じる/.test(b.textContent));
    for (const p of pref) {
      const b = bs.find(b => b.textContent.trim().startsWith(p));
      if (b) {
        if (p == 'ヒント') { if (hintDone) continue; hintDone = true } else hintDone = false;
        b.click(); window.__log.push(p); return
      }
    }
    if (dl.length && bs.length) { bs[0].click(); window.__log.push('dlg:' + bs[0].textContent.trim().slice(0, 8)); return }
    // 手札・場の光っている札・手札の最後
    const lit = [...document.querySelectorAll('.pick,.hl,.can,.ok,.sel-ok,.glow,.match')].filter(e => e.offsetParent);
    const h = document.getElementById('hand') || document.getElementById('my');
    const cs = h ? [...(h.querySelector('.cd') ? h.querySelectorAll('.cd') : h.children)].filter(e => e.offsetParent && e.getBoundingClientRect().width > 15) : [];
    const t = lit[0] || cs[cs.length - 1];
    if (t) { t.click(); window.__log.push('tap') }
  }, 500);
  return 'start';
})()
