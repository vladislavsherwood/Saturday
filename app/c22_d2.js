/* c22 диагностика 2: сделки F75p (BTC, ETH, SOL; сдвиг 0) с 2025-09 — покупки из резерва и продажи по семьям, доля резерва. */
const B = require('./c22_lib.js'); B.tee('d2');
const { C, F75p, T, P } = B; const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const R = C.mini.rules;
for (const nm of ['BTC', 'ETH', 'SOL']) {
  const X = B.C.BY[nm], tr = []; const pol = { ...F75p, trace: tr, wick: { ...F75p.wick, log: [] }, wickX: F75p.wickX.map((w) => ({ ...w, log: [] })) };
  const r = P.edge(X, C.mini, 0, 'full', true, pol);
  const t0 = T('2025-09-01'); const ev = [];
  for (const x of r.tr) if (X.t[x.i] >= t0) ev.push([X.t[x.i], `${x.s > 0 ? 'B' : 'S'}:${x.q >= 0 ? R[x.q].f + x.q : x.q}${x.bb ? 'bb' : ''} ${x.amt.toFixed(0)}`]);
  for (const L of [pol.wick.log, ...pol.wickX.map((w) => w.log)]) for (const [, i, k, amt] of L) if (X.t[i] >= t0) ev.push([X.t[i], `W${k} ${amt.toFixed(0)}`]);
  ev.sort((a, b) => a[0] - b[0]);
  const cs = new Map(tr.map(([i, cash, units]) => [X.t[i], [cash, units * X.c[i]]]));
  let last = ''; const rows = [];
  for (const [t, s] of ev) { const [cash, v] = cs.get(t); rows.push(`${day(t).slice(5)} ${s} (рез ${(100 * cash / (cash + v)).toFixed(0)}%, ${X.c[X.t.indexOf ? Array.prototype.indexOf.call(X.t, t) : 0].toFixed(0)})`); }
  console.log(`== ${nm}: ` + rows.join('; '));
}
