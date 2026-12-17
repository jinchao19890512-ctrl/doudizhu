// 1局を自動で進める（点検用。test/ui-check.mjs が結果の板を出すのに使う）。#res が出たら止まる。window.__log に押した物を残す
(() => {
  if (window.__auto) return 'already';
  window.__log = [];
  const vis = e => e && e.getClientRects().length && !e.disabled && getComputedStyle(e).visibility != 'hidden';
  const pref = ['ヒント', 'おすすめに戻す', '交換', '出す', 'ロン', 'ツモ', 'あがる', '上がる', 'ストップ', '스톱', '勝負', 'こいこいしない', 'スタンド', 'チェック', 'コール', 'オールイン', 'この3枚を渡す', '枚を返す', 'おまかせ', 'かす2枚', '萬', 'パス', 'しない', 'ならない', '奪わない', 'スキップ', '見送る', 'ない', '次へ', 'OK', '配る'];
  let hintDone = false, playN = -1, playTry = 0; // 「出す」の後に手札が減らなければ：もう一度「出す」（反則上がりの確かめ）、それでもだめなら「パス」（大富豪の担当）
  const handN = () => { const h = document.getElementById('hand') || document.getElementById('my'); return h ? h.querySelectorAll('.cd,.tl').length || h.children.length : -1 };
  window.__auto = setInterval(() => {
    const res = document.querySelector('.hub-res,.mj-res') || document.getElementById('res'); // 共通の結果（HUB.result・MJ.result）も結果の板（大富豪の担当）
    if (res && !res.hidden && res.getClientRects().length) { clearInterval(window.__auto); window.__log.push('RES'); return } // offsetParent は position:fixed の板（闘地主）でいつも null なので使わない
    const ms = document.getElementById('ms'); // ポーカーは結果の板を出さない：ハンドの終わり（#ms に「○○の勝ち」）で止まる
    if (/poker\.html/.test(location.pathname) && ms && /の勝ち/.test(ms.textContent)) { clearInterval(window.__auto); window.__log.push('HAND'); return }
    const lc = document.querySelector('#dlb[open] #lbcr:not([hidden]) button'); // 入口の板が開いたまま（確かめで「このまま続ける」を押した後）なら「続きから」（闘地主の担当）
    if (lc && !document.querySelector('.ent-ask[open]')) { lc.click(); window.__log.push('続きから'); return }
    const dl = [...document.querySelectorAll('dialog[open]')].filter(d => d.id != 'dlb');
    const scope = dl.length ? dl : [document];
    const bs = scope.flatMap(s => [...s.querySelectorAll('button')]).filter(vis).filter(b => !/ロビー|最初から|CPU|ルール|残り札|配り直す|クリア|ランキング|閉じる/.test(b.textContent));
    if (playN >= 0) { const n = handN(); if (n == playN) { playTry++; const b = playTry == 1 ? bs.find(b => b.textContent.trim() == '出す') : bs.find(b => /^(パス|見送)/.test(b.textContent.trim())); if (playTry >= 2) playN = -1; if (b) { b.click(); window.__log.push(playTry == 1 ? '出す（再）' : 'パス（詰まり）'); return } } else { playN = -1; playTry = 0 } }
    for (const p of pref) {
      const lb = b => (b.textContent.trim() || b.getAttribute('aria-label') || '') + (b.classList.contains('ent-hint') && b.id != 'auxb' ? 'ヒント' : ''); // 💡 の丸（.ent-hint）もヒント
      const b = bs.find(b => lb(b).startsWith(p) || (p == 'ヒント' && b.classList.contains('ent-hint') && b.id != 'auxb') || (p == 'かす2枚' && lb(b).includes('かす2枚')) || (p == '枚を返す' && /^\d枚を返す/.test(lb(b))));
      if (b) {
        if (p == 'ヒント') { if (hintDone) continue; hintDone = true } else hintDone = false;
        if (p == '出す' && playN < 0) { playN = handN(); playTry = 0 }
        b.click(); window.__log.push(p); return
      }
    }
    if (dl.length && bs.length) { bs[0].click(); window.__log.push('dlg:' + bs[0].textContent.trim().slice(0, 8)); return }
    // 手札・場の光っている札・手札の最後
    const lit = [...document.querySelectorAll('.pick,.hl,.can,.sel-ok,.glow,.match')].filter(e => e.offsetParent);
    const h = document.getElementById('hand') || document.getElementById('my');
    const cs = h ? [...(h.querySelector('.cd') ? h.querySelectorAll('.cd') : h.children)].filter(e => e.offsetParent && e.getBoundingClientRect().width > 15) : [];
    const t = lit[0] || cs[cs.length - 1];
    if (t) { const r = t.getBoundingClientRect(), o = { bubbles: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, pointerId: 1, isPrimary: true }; t.dispatchEvent(new PointerEvent('pointerdown', o)); t.dispatchEvent(new PointerEvent('pointerup', o)); t.click(); window.__log.push('tap') } // 大富豪は PointerEvent で札を選ぶ
  }, 500);
  return 'start';
})()
