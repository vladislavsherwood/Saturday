/* c10a круг 8: обобщение. Тот же механизм (путы на ρ резерва при высокой IV, sizeLock + unlock) на монетах без IV в данных: IV = регрессионное прокси (к. 4) без якоря, улыбка BTC — модель.
   (а) крупные чистой выборки кроме BTC/ETH/SOL: XRP, BNB, ADA, LTC, TRX, BCH (у XRP, TRX, BNB сейчас есть USDC-опционы Deribit); (б) все монеты экзамена, 50 случ. и 100 новых без сбойных минимумов
   (badWick, c9n_pf) с историей ≥ 3 лет — справка (опционов у них нет). Δ лог к combo8, худший сдвиг; лучше/хуже. */
const A = require('./c10a_lib.js'); A.tee('r8'); require('./c10a_cal_apply.js')(A);
const pf = require('./c9n_pf.js');
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p, SL = { sizeLock: 1, unlock: 1 };
const BIG = ['XRP', 'BNB', 'ADA', 'LTC', 'TRX', 'BCH'].map((n) => A.C.BY[n]);
const seen = new Set(); const REST = []; for (const g of ['ex', 'rnd', 'n100']) for (const X of A.L.G[g]) if (!seen.has(X.name) && !pf.badWick(X) && X.n >= 1095) { seen.add(X.name); REST.push(X); }
console.log('крупных', BIG.length, '; прочих чистых с ≥ 3 лет', REST.length);
const summ = (D, Xs, pt = 'full') => { const v = Xs.map((X) => D[X.name][pt]); const m = v.reduce((s, x) => s + x, 0) / v.length; return `ср ${A.f3(m)} лучше/хуже ${v.filter((x) => x > 1e-9).length}/${v.filter((x) => x < -1e-9).length}`; };
for (const [p, rho, m, d] of [[0.7, 0.2, 0.1, 7], [0.7, 0.2, 0.2, 14], [0.8, 0.2, 0.2, 30], [0.7, 0.1, 0.1, 7]]) {
  const o = A.mkOpt({ idle: { rho, m, d, every: d, protect: 1, when: hi(p) }, ...SL }), nm = `p${p * 100} ρ${rho} −${m * 100}% ${d}д`;
  const DB = A.deltaX(o, BIG); console.log(`${nm} | крупные: ${BIG.map((X) => `${X.name} ${A.f3(DB[X.name].full)}`).join(' ')} | ${summ(DB, BIG)} | h1 ${summ(DB, BIG, 'h1')} | h2 ${summ(DB, BIG, 'h2')}`);
  const DR = A.deltaX(o, REST, ['full']); const segs = ['alt', 'meme'].map((sg) => { const Xs = REST.filter((X) => X.seg === sg); return Xs.length ? `${sg} (${Xs.length}) ${summ(DR, Xs)}` : ''; }).join(' | ');
  console.log(`      прочие чистые: ${summ(DR, REST)} | ${segs}`);
}
