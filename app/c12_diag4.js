/* c12 диагностика: чем отличается исполнение лесенок F75p «основная раньше» и «по убыванию лимита» (PEPE, сдвиг 0). */
const B = require('./c12_lib.js'); const { scalp } = require('./c12_sc.js');
const X = B.C.BY[process.argv[2] || 'PEPE'];
const run = (ord) => { const log = [], tr = []; const p = { ...B.F75p, trace: tr, wick: { ...B.F75p.wick, log }, wickX: B.F75p.wickX.map((x, k) => ({ ...x, log: { push: (r) => log.push([...r, 'x' + k]) } })) };
  const e = B.P.edge(X, B.C.mini, 0, 'full', false, ord ? scalp(p, []) : p).e; return { e, log, tr }; };
const a = run(false), b = run(true); console.log('итог', a.e.toFixed(1), b.e.toFixed(1));
const d = (i) => new Date(X.t[i] * 864e5).toISOString().slice(0, 10);
const key = (r) => `${r[1]}`; const days = [...new Set([...a.log, ...b.log].map((r) => r[1]))].sort((x, y) => x - y);
let shown = 0;
for (const i of days) { const la = a.log.filter((r) => r[1] === i), lb = b.log.filter((r) => r[1] === i);
  const f = (L) => L.map((r) => `${r[6] || 'm'}${Math.round(r[2] * 100)}:$${r[3].toFixed(0)}@${(r[4] / X.c[i - 1]).toFixed(2)}`).join(' ');
  if (f(la) !== f(lb) && shown++ < 12) console.log(d(i), 'низ/вчера', (X.l[i] / X.c[i - 1]).toFixed(2), 'закр/вчера', (X.c[i] / X.c[i - 1]).toFixed(2), '| осн-раньше:', f(la), '| по лимиту:', f(lb), '| кэш', a.tr[i - 1][1].toFixed(0), b.tr[i - 1][1].toFixed(0));
}
