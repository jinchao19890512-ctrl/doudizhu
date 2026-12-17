// 試し用の偽の Firebase（compat 版の一部）。本番に通信せず、同じブラウザの複数タブで卓・待ち合わせ・成績を試す。
// 使い方：ページの読み込みより先にこのファイルを入れる（CDP の Page.addScriptToEvaluateOnNewDocument、または
//   DevTools のスニペット→再読み込みでは遅いので不可）。入っていれば net.js は本物を読み込まない（window.firebase があるため）。
// - 木は localStorage['FAKEFB']、ほかのタブへは storage イベントで届く
// - uid はタブごと（sessionStorage）。成績用の 'rank' アプリも同じ uid
// - onDisconnect：タブを閉じる（ページが無くなる）と、ほかのタブが代わりに実行する。生きているかは Web Locks（タブごとの鍵を持ち続ける）で見る
// - ServerValue.TIMESTAMP・transaction・.info/connected（常に true）に対応。イベントは 'value' だけ
// 中身を消す：FAKEFB.clear()（IndexedDB と localStorage の写しの両方）
(() => {
  const K = 'FAKEFB', OD = 'FAKEFB-od', ls = localStorage;
  const uid = sessionStorage.getItem('fakefb-uid') || ('fu' + Math.random().toString(36).slice(2, 10));
  sessionStorage.setItem('fakefb-uid', uid);
  const rd = (k, d) => { try { return JSON.parse(ls.getItem(k)) ?? d } catch (e) { return d } };
  const parts = p => String(p || '').split('/').filter(Boolean);
  const get = (t, ps) => { for (const p of ps) { if (t == null || typeof t != 'object') return null; t = t[p] } return t ?? null };
  const sv = v => v && typeof v == 'object' ? (v['.sv'] == 'timestamp' ? Date.now() : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sv(x)]))) : v;
  const prune = v => { if (v && typeof v == 'object') { for (const k in v) { v[k] = prune(v[k]); if (v[k] == null) delete v[k] } return Object.keys(v).length ? v : null } return v ?? null };
  // 書き込みはすべて、タブをまたいで1つずつ（navigator.locks）・正本は IndexedDB（localStorage はタブごとに古い写しを持つことがあり、
  // 古い木を丸ごと書き戻して席が消えていた：点検役）。localStorage['FAKEFB'] は読む側（once・on）のための写し
  const apply = (root, ps, v) => { if (!ps.length) return prune(sv(v)) || {}; let t = root; for (const p of ps.slice(0, -1)) { if (!t[p] || typeof t[p] != 'object') t[p] = {}; t = t[p] } t[ps[ps.length - 1]] = sv(v); return prune(root) || {} };
  const idb = new Promise((ok, ng) => { const q = indexedDB.open('FAKEFB', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => ng(q.error) });
  const io = (mode, f) => idb.then(db => new Promise((ok, ng) => { const t = db.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r && r.result); t.onerror = () => ng(t.error) }));
  const lock = f => navigator.locks ? navigator.locks.request(K, f) : f();
  // mut(root) が新しい木を返す。正本はいつも IndexedDB から読む（localStorage の「無い」はほかのタブの書き込みがまだ届いていないだけのことがあり、空の木から書いて先の人の m を消していた：4タブ同時の計測）。中身を消すのは FAKEFB.clear()
  const commit = mut => lock(async () => { let root = (await io('readonly', st => st.get('t'))) || {}; const out = mut(root); if (out && out.root) root = out.root; root.__n = (root.__n || 0) + 1; await io('readwrite', st => st.put(root, 't')); ls.setItem(K, JSON.stringify(root)); maxN = Math.max(maxN, root.__n); fire(); return out });
  const put = (ps, v) => commit(root => ({ root: apply(root, ps, v) }));
  const L = []; // {ps, cb}
  let last = new Map();
  function fire() {
    const root = rd(K, {});
    for (const l of L.slice()) { const v = l.ps[0] == '.info' ? true : get(root, l.ps), s = JSON.stringify(v); if (last.get(l) !== s) { last.set(l, s); setTimeout(() => L.includes(l) && l.cb(snap(l.ps, v)), 0) } }
  }
  let maxN = 0; // 計測：写し（localStorage）がタブをまたいで順を違えて古い木に戻ったら残す（四川で席が1つ消えて見えた件：点検役）
  addEventListener('storage', e => { if (e.key != K) return; if (e.newValue == null) { maxN = 0; return fire() } const n = (rd(K, {}) || {}).__n || 0; if (n < maxN) { const m = '写しが戻った ' + n + '<' + maxN; console.warn('FAKEFB', m); window.__L && __L('fake', m) } else maxN = n; fire() });
  const snap = (ps, v) => ({ key: ps[ps.length - 1] || null, val: () => v == null ? null : JSON.parse(JSON.stringify(v)), exists: () => v != null,
    child: c => snap(ps.concat(parts(c)), get(v, parts(c))), forEach(f) { for (const k in (v || {})) if (f(snap(ps.concat(k), v[k]))) return true; return false },
    numChildren: () => v && typeof v == 'object' ? Object.keys(v).length : 0 });
  // onDisconnect の予約（タブごと）
  // 予約はタブごとの鍵（OD + ':' + uid）に置く。1つの表を全タブで丸ごと書くと、ほかのタブの予約を消していた（点検役）
  const mine = OD + ':' + uid, me = () => rd(mine, null) || { at: Date.now(), ops: [] };
  const odSet = f => { const x = me(); f(x); x.at = Date.now(); ls.setItem(mine, JSON.stringify(x)) };
  const runOps = k => { const ops = (rd(k, {}) || {}).ops || []; if (!ops.length) return ls.removeItem(k); if (busy.has(k)) return; busy.add(k); commit(root => { const now = (rd(k, {}) || {}).ops || []; ls.removeItem(k); for (const [p, v] of now) root = apply(root, parts(p), v); return { root } }) /* 鍵の中で予約を読み直して消す（2つのタブが同じ予約を二重に当てない：点検役） */.finally(() => busy.delete(k)) }, busy = new Set();
  // 生きている印：ページがある間ずっと鍵を持つ（閉じる・移ると放される）。心拍だけで見ると、裏に回って timer が間引かれた生きたタブの予約を実行し、待っている人の m・座った席を消していた（4タブ同時の計測）
  const ALIVE = 'FAKEFB-alive:';
  if (navigator.locks) navigator.locks.request(ALIVE + uid, () => new Promise(() => {}));
  { const old = rd(mine, null); if (old && old.ops.length) { ls.removeItem(mine); commit(root => { for (const [p, v] of old.ops) root = apply(root, parts(p), v); return { root } }) } } // 同じタブの前のページの予約（再読み込み）は、自分で実行してから始める
  setInterval(() => { if (ls.getItem(mine)) odSet(() => {}); const ks = []; for (let i = ls.length - 1; i >= 0; i--) { const k = ls.key(i); if (k && k.startsWith(OD + ':') && k != mine) ks.push(k) }
    if (navigator.locks) navigator.locks.query().then(q => { const h = new Set(q.held.map(x => x.name)); for (const k of ks) if (!h.has(ALIVE + k.slice(OD.length + 1))) runOps(k) });
    else for (const k of ks) if (Date.now() - ((rd(k, {}) || {}).at || 0) > 4000) runOps(k) }, 1000);
  addEventListener('pagehide', () => { const x = rd(mine, null); if (x) { x.at = 0; ls.setItem(mine, JSON.stringify(x)) } }); // 閉じる時は心拍を0に：ほかのタブが1秒以内に代わりに実行する（閉じるタブの非同期の書き込みは終わらないことがある）
  function ref(path) {
    const ps = parts(path), p = ps.join('/');
    const r = {
      key: ps[ps.length - 1] || null, toString: () => p,
      child: c => ref(ps.concat(parts(c)).join('/')),
      set: v => put(ps, v).then(() => {}),
      update: o => commit(root => { for (const k in o) root = apply(root, ps.concat(parts(k)), o[k]); return { root } }).then(() => {}),
      remove: () => put(ps, null).then(() => {}),
      push(v) { const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), c = r.child(k); const pr = v === undefined ? Promise.resolve() : c.set(v); return Object.assign(c, { then: (f, g) => pr.then(() => ref(c.toString())).then(f, g) }) },
      once: (ev, cb) => { const s = snap(ps, ps[0] == '.info' ? true : get(rd(K, {}), ps)); cb && cb(s); return Promise.resolve(s) },
      on(ev, cb) { const l = { ps, cb, r: p }; L.push(l); last.delete(l); fire(); return cb },
      off(ev, cb) { for (let i = L.length - 1; i >= 0; i--) if (L[i].r == p && (!cb || L[i].cb == cb)) L.splice(i, 1) },
      transaction(fn, done) { // 鍵の中で正本から読み、その道だけを書く
        return commit(root => {
          const cur = get(root, ps), nv = fn(cur == null ? null : JSON.parse(JSON.stringify(cur))), ok = nv !== undefined;
          if (ok) root = apply(root, ps, nv);
          return { root, committed: ok, snapshot: snap(ps, get(root, ps)) };
        }).then(o => { done && setTimeout(() => done(null, o.committed, o.snapshot), 0); return { committed: o.committed, snapshot: o.snapshot } });
      },
      onDisconnect: () => ({
        set: v => { odSet(x => { x.ops = x.ops.filter(o => o[0] != p); x.ops.push([p, v]) }); return Promise.resolve() },
        remove: () => { odSet(x => { x.ops = x.ops.filter(o => o[0] != p); x.ops.push([p, null]) }); return Promise.resolve() },
        update: o => { odSet(x => { for (const k in o) x.ops.push([p + '/' + k, o[k]]) }); return Promise.resolve() },
        cancel: () => { odSet(x => { x.ops = x.ops.filter(o => o[0] != p && !o[0].startsWith(p + '/')) }); return Promise.resolve() },
      }),
    };
    return r;
  }
  const auth = () => ({ currentUser: { uid }, setPersistence: () => Promise.resolve(), signInAnonymously: () => Promise.resolve({ user: { uid } }), onAuthStateChanged: cb => { setTimeout(() => cb({ uid }), 0); return () => {} } });
  const db = { ref };
  const mkApp = (options, name = '[DEFAULT]') => ({ name, options, auth, database: () => db });
  const apps = [];
  const F = {
    apps, initializeApp(o, n) { const a = mkApp(o, n); apps.push(a); return a },
    app: n => apps.find(a => a.name == (n || '[DEFAULT]')) || apps[0],
    auth: Object.assign(auth, { Auth: { Persistence: { SESSION: 'session', LOCAL: 'local', NONE: 'none' } } }),
    database: Object.assign(() => db, { ServerValue: { TIMESTAMP: { '.sv': 'timestamp' } } }),
  };
  window.firebase = F; window.FAKEFB = { uid, clear: () => { maxN = 0; ls.removeItem(K); io('readwrite', st => st.clear()) }, dump: () => rd(K, {}), dumpIdb: () => io('readonly', st => st.get('t')) };
})();
// 試しでは音を出さない（本人 12-17「いらない音声がたまに流れる、やめて」）。偽 Firebase を入れる道具は全部これで無音になる。Chrome は起動に --mute-audio も付ける
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { const R = AC.prototype.resume; AC.prototype.resume = function () { return Promise.resolve() }; const S = AC.prototype.suspend;
    const W = function (...a) { const c = new AC(...a); try { S.call(c) } catch (e) {} return c }; W.prototype = AC.prototype; window.AudioContext = window.webkitAudioContext = W; void R }
  const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return P.call(this) };
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
})();
// 試しでは音を出さない（本人 12-17「いらない音声がたまに流れる、やめて」）。偽 Firebase を入れる道具は全部これで無音になる。Chrome は起動に --mute-audio も付ける
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { const R = AC.prototype.resume; AC.prototype.resume = function () { return Promise.resolve() }; const S = AC.prototype.suspend;
    const W = function (...a) { const c = new AC(...a); try { S.call(c) } catch (e) {} return c }; W.prototype = AC.prototype; window.AudioContext = window.webkitAudioContext = W; void R }
  const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return P.call(this) };
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
})();
