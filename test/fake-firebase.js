// 試し用の偽の Firebase（compat 版の一部）。本番に通信せず、同じブラウザの複数タブで卓・待ち合わせ・成績を試す。
// 使い方：ページの読み込みより先にこのファイルを入れる（CDP の Page.addScriptToEvaluateOnNewDocument、または
//   DevTools のスニペット→再読み込みでは遅いので不可）。入っていれば net.js は本物を読み込まない（window.firebase があるため）。
// - 木は localStorage['FAKEFB']、ほかのタブへは storage イベントで届く
// - uid はタブごと（sessionStorage）。成績用の 'rank' アプリも同じ uid
// - onDisconnect：タブを閉じる（pagehide）か、4秒心拍が止まると、ほかのタブが代わりに実行する
// - ServerValue.TIMESTAMP・transaction・.info/connected（常に true）に対応。イベントは 'value' だけ
// 中身を消す：localStorage.removeItem('FAKEFB')
(() => {
  const K = 'FAKEFB', OD = 'FAKEFB-od', ls = localStorage;
  const uid = sessionStorage.getItem('fakefb-uid') || ('fu' + Math.random().toString(36).slice(2, 10));
  sessionStorage.setItem('fakefb-uid', uid);
  const rd = (k, d) => { try { return JSON.parse(ls.getItem(k)) ?? d } catch (e) { return d } };
  const parts = p => String(p || '').split('/').filter(Boolean);
  const get = (t, ps) => { for (const p of ps) { if (t == null || typeof t != 'object') return null; t = t[p] } return t ?? null };
  const sv = v => v && typeof v == 'object' ? (v['.sv'] == 'timestamp' ? Date.now() : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sv(x)]))) : v;
  const prune = v => { if (v && typeof v == 'object') { for (const k in v) { v[k] = prune(v[k]); if (v[k] == null) delete v[k] } return Object.keys(v).length ? v : null } return v ?? null };
  function put(ps, v) {
    const root = rd(K, {}) || {};
    if (!ps.length) { ls.setItem(K, JSON.stringify(prune(sv(v)) || {})); return fire() }
    let t = root; for (const p of ps.slice(0, -1)) { if (!t[p] || typeof t[p] != 'object') t[p] = {}; t = t[p] }
    t[ps[ps.length - 1]] = sv(v); ls.setItem(K, JSON.stringify(prune(root) || {})); fire();
  }
  const L = []; // {ps, cb}
  let last = new Map();
  function fire() {
    const root = rd(K, {});
    for (const l of L.slice()) { const v = l.ps[0] == '.info' ? true : get(root, l.ps), s = JSON.stringify(v); if (last.get(l) !== s) { last.set(l, s); setTimeout(() => L.includes(l) && l.cb(snap(l.ps, v)), 0) } }
  }
  addEventListener('storage', e => { if (e.key == K) fire() });
  const snap = (ps, v) => ({ key: ps[ps.length - 1] || null, val: () => v == null ? null : JSON.parse(JSON.stringify(v)), exists: () => v != null,
    child: c => snap(ps.concat(parts(c)), get(v, parts(c))), forEach(f) { for (const k in (v || {})) if (f(snap(ps.concat(k), v[k]))) return true; return false },
    numChildren: () => v && typeof v == 'object' ? Object.keys(v).length : 0 });
  // onDisconnect の予約（タブごと）
  const od = () => rd(OD, {}) || {};
  const odSet = f => { const o = od(); o[uid] = o[uid] || { at: Date.now(), ops: [] }; f(o[uid]); ls.setItem(OD, JSON.stringify(o)) };
  const runOps = (o, u) => { for (const [p, v] of (o[u] && o[u].ops) || []) put(parts(p), v); delete o[u] };
  setInterval(() => { const o = od(); if (o[uid]) o[uid].at = Date.now(); for (const u in o) if (u != uid && Date.now() - o[u].at > 4000) runOps(o, u); ls.setItem(OD, JSON.stringify(o)) }, 1000);
  addEventListener('pagehide', () => { const o = od(); runOps(o, uid); ls.setItem(OD, JSON.stringify(o)) });
  function ref(path) {
    const ps = parts(path), p = ps.join('/');
    const r = {
      key: ps[ps.length - 1] || null, toString: () => p,
      child: c => ref(ps.concat(parts(c)).join('/')),
      set: v => { put(ps, v); return Promise.resolve() },
      update: o => { for (const k in o) put(ps.concat(parts(k)), o[k]); return Promise.resolve() },
      remove: () => { put(ps, null); return Promise.resolve() },
      push(v) { const k = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), c = r.child(k); const pr = v === undefined ? Promise.resolve() : c.set(v); return Object.assign(c, { then: (f, g) => pr.then(() => ref(c.toString())).then(f, g) }) },
      once: (ev, cb) => { const s = snap(ps, ps[0] == '.info' ? true : get(rd(K, {}), ps)); cb && cb(s); return Promise.resolve(s) },
      on(ev, cb) { const l = { ps, cb, r: p }; L.push(l); last.delete(l); fire(); return cb },
      off(ev, cb) { for (let i = L.length - 1; i >= 0; i--) if (L[i].r == p && (!cb || L[i].cb == cb)) L.splice(i, 1) },
      transaction(fn, done) {
        const cur = get(rd(K, {}), ps), nv = fn(cur == null ? null : JSON.parse(JSON.stringify(cur)));
        const ok = nv !== undefined; if (ok) put(ps, nv);
        const s = snap(ps, get(rd(K, {}), ps)); done && setTimeout(() => done(null, ok, s), 0);
        return Promise.resolve({ committed: ok, snapshot: s });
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
  window.firebase = F; window.FAKEFB = { uid, clear: () => ls.removeItem(K), dump: () => rd(K, {}) };
})();
// 試しでは音を出さない（本人 12-17「いらない音声がたまに流れる、やめて」）。偽 Firebase を入れる道具は全部これで無音になる。Chrome は起動に --mute-audio も付ける
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) { const R = AC.prototype.resume; AC.prototype.resume = function () { return Promise.resolve() }; const S = AC.prototype.suspend;
    const W = function (...a) { const c = new AC(...a); try { S.call(c) } catch (e) {} return c }; W.prototype = AC.prototype; window.AudioContext = window.webkitAudioContext = W; void R }
  const P = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { this.muted = true; this.volume = 0; return P.call(this) };
  if (window.speechSynthesis) window.speechSynthesis.speak = () => {};
})();
