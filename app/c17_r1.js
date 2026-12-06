/* c17 круг 1: точность продаж основы (combo8 с F75p) по корзинам d30 BTC и d30 монеты: цена через 30/90 дн после продажи правила.
   Подбор — отбор (sel); экзамен + 50 сл. + 100 новых — проверка (печатаю отдельно). Вариантов: 0 (диагностика). */
const B = require('./c17_lib.js'); B.tee('r1');
const { P, C, F75p, sg, dser } = B;
const G = P.load();
const BK = [[-9, -0.2], [-0.2, -0.15], [-0.15, -0.1], [-0.1, -0.05], [-0.05, 0], [0, 0.05], [0.05, 0.1], [0.1, 0.2], [0.2, 9]];
const bn = (v) => BK.findIndex(([a, b]) => v >= a && v < b);
function collect(gs, lag = 0) {
  const out = [];
  for (const g of gs) for (const X of (g === 'mine' ? B.MINEX() : G[g])) {
    const R = B.PT.compile(X, C.mini.rules); const { tr } = P.edge(X, C.mini, lag, 'full', true, F75p);
    const db = dser(X, { src: 'btc' }), dc = dser(X, { src: 'coin' });
    for (const t of tr) if (t.s < 0) { const j = t.i - 1 - lag; out.push({ X, i: t.i, amt: t.amt, p: t.p, db: db[j], dc: dc[j], f: R[t.q] ? R[t.q].r.f : '?' }); }
  }
  return out;
}
const ACCH = [30, 90];
function row(nm, S) { const r = B.acc(S, ACCH); return `${nm.padEnd(22)} ` + ACCH.map((h) => `${h}д: n ${String(r[h].n).padStart(5)} $${(r[h].W / 1000).toFixed(0).padStart(5)}k выше ${(100 * r[h].ok).toFixed(0).padStart(3)}% лог ${sg(r[h].lg)}`).join(' | '); }
for (const [nm, gs] of [['ПОДБОР: отбор', ['sel']], ['ПРОВЕРКА: экзамен + 50 сл. + 100н', ['ex', 'rnd', 'n100']], ['монеты пользователя', ['mine']]]) {
  const S = collect(gs);
  console.log(`\n== ${nm}: продаж ${S.length}`);
  console.log(row('все', S));
  console.log('-- по d30 BTC (день решения):');
  BK.forEach(([a, b], k) => console.log(row(`d30 BTC ${(a * 100).toFixed(0)}…${(b * 100).toFixed(0)}%`, S.filter((s) => bn(s.db) === k))));
  console.log('-- по d30 монеты:');
  BK.forEach(([a, b], k) => console.log(row(`d30 мон ${(a * 100).toFixed(0)}…${(b * 100).toFixed(0)}%`, S.filter((s) => bn(s.dc) === k))));
  console.log('-- по семьям:');
  for (const f of [...new Set(S.map((s) => s.f))]) { const Sf = S.filter((s) => s.f === f); console.log(row(`${f}`, Sf)); console.log(row(`  ${f} d30 BTC < −10%`, Sf.filter((s) => s.db < -0.1))); console.log(row(`  ${f} d30 BTC > 0`, Sf.filter((s) => s.db > 0))); }
}
