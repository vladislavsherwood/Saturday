/* c10a круг 1: диагностика «чистой» продажи опционов (без стратегии): P&L проданного опциона на 1 монету номинала, в % страйка (пут) / цены (колл),
   по закрытию дня i, экспирация через d дней; цена — модель стенда (DVOL/реализ. × калибровка, улыбка, спред, комиссии). Средние по годам и по режимам combo8
   (дни сигналов продажи / покупки из резерва / прочие), а также при высоком DVOL. Монеты BTC/ETH/SOL. Аргумент: cons — консервативные цены, flat — без улыбки. */
const A = require('./c10a_lib.js'); const { XS, S, C8, P, C } = A;
const arg = process.argv.slice(2);
A.tee('r1' + (arg.length ? '_' + arg.join('_') : ''));
require('./c10a_cal_apply.js')(A, arg.includes('flat'), A.OPT || JSON.parse(require('fs').readFileSync(A.LOG + 'opt_partial.json', 'utf8')));
const pr = arg.includes('cons') ? 'cons' : 'central', o = A.mkOpt({}, pr);
for (const X of XS) {
  const tr = P.edge(X, C8, 0, 'full', true, C.polW).tr, sig = new Int8Array(X.n); for (const t of tr) sig[t.i] = t.s; // 1 — покупка из резерва, −1 — продажа
  const rows = [];
  for (const [cp, m, d] of [['P', 0, 30], ['P', 0.1, 30], ['P', 0.2, 30], ['P', 0.1, 7], ['C', 0, 30], ['C', 0.1, 30], ['C', 0.2, 30], ['C', 0.1, 7]]) {
    const by = {}, add = (k, v) => { (by[k] = by[k] || []).push(v); };
    for (let i = 60; i + d < X.n; i++) {
      const p = X.c[i], K = cp === 'P' ? p * (1 - m) : p * (1 + m), q = S.quote(o, X, i, cp, K, d), pe = X.c[i + d];
      const pay = cp === 'P' ? Math.max(0, K - pe) : Math.max(0, pe - K), df = pay > 0 ? Math.min(0.00015 * pe, 0.125 * pay) : 0;
      const pnl = (q.bid - pay - df) / (cp === 'P' ? K : p) * 100;
      add(A.year(X, i), pnl); add('все', pnl); add(sig[i] > 0 ? 'дни покупки' : sig[i] < 0 ? 'дни продажи' : 'без сигнала', pnl);
      const dv = X.ind.op_dvp[i]; if (isFinite(dv)) add(dv > 0.8 ? 'DVOL p>0,8' : dv < 0.2 ? 'DVOL p<0,2' : 'DVOL p 0,2–0,8', pnl);
      add('премия', q.bid / (cp === 'P' ? K : p) * 100);
    }
    const mn = (v) => v.reduce((s, x) => s + x, 0) / v.length;
    rows.push(`${X.name} ${cp} ${m * 100}% ${d}д: ` + Object.entries(by).map(([k, v]) => `${k} ${mn(v).toFixed(2)}${k === 'все' || k.startsWith('дни') || k.startsWith('без') ? ` (n ${v.length})` : ''}`).join(' | '));
  }
  rows.forEach((r) => console.log(r));
}
