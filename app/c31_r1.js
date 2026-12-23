/* c31 круг 1: картина без подбора — рост монет после сигнала по ДНЮ сигнала. Единица — эпизод рынка (перерыв 10 дней, по BTC); монеты пользователя + все чистые (среднее по монетам в день). */
const Z = require('./c31_lib.js'), { feat, BX, UNIQ, T, q, rng, sg } = Z; const lg = Z.log('r1'), F = feat(BX), day = (t) => new Date(t * 864e5).toISOString().slice(0, 10), nm = ['', 'Б покупки', 'Р разворот', 'С продажи на страхе', 'В вершины'];
const idx = UNIQ.map((X) => { const F2 = feat(X); return { X, F: F2, o: BX.t[0] - X.t[0] }; });
// ближайшая противоположная сделка: для покупок — следующий день продажи, для продаж — следующий день покупки из резерва
for (const o of idx) { const n = o.X.n, nx = [new Int32Array(n).fill(-1), new Int32Array(n).fill(-1)]; let s = -1, b = -1; for (let j = n - 1; j >= 0; j--) { nx[0][j] = s; nx[1][j] = b; if (o.F.g[j] >= 3) s = j; if (o.F.g[j] === 1 || o.F.g[j] === 2) b = j; } o.nx = nx; }
const H = [7, 30, 90, 180, 'до']; // среднее по монетам логарифма роста с закрытия дня сделки (j+1)
function fw(b, k, h) { let s = 0, m = 0; for (const o of idx) { const j = b + o.o; if (j < 60 || j + 1 >= o.X.n || o.F.g[j] !== k) continue; const e = h === 'до' ? o.nx[k <= 2 ? 0 : 1][j] : j + 1 + h; if (e < 0 || e + 1 > o.X.n - (h === 'до' ? 1 : 0)) continue; const x = Math.log(o.X.c[h === 'до' ? e + 1 : e] / o.X.c[j + 1]); if (isFinite(x)) { s += x; m++; } } return m ? s / m : NaN; }
const B_ = [[1, 1, '1'], [2, 3, '2–3'], [4, 7, '4–7'], [8, 14, '8–14'], [15, 30, '15–30'], [31, 999, '31+']], mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const boot = (a) => { const r = rng(1), o = []; for (let i = 0; i < 1000; i++) { let s = 0; for (let k = 0; k < a.length; k++) s += a[Math.floor(r() * a.length)]; o.push(s / a.length); } return [q(o, .05), q(o, .95)]; };
const OUT = {};
for (const k of [1, 2, 3, 4]) { const E = []; for (const j of F.list[k - 1]) { if (BX.t[j] < T('2018-02-01')) continue; const id = F.dg[k][10].ep[j]; let e = E[E.length - 1]; if (!e || e.id !== id) E.push((e = { id, d: [] })); e.d.push(j); }
  lg(`\n=== ${nm[k]}: эпизодов ${E.length}, дней ${E.reduce((s, e) => s + e.d.length, 0)}; длина эпизода (дней с сигналом): середина ${q(E.map((e) => e.d.length), .5)}, 90% ${q(E.map((e) => e.d.length), .9)}`); lg('эпизоды: ' + E.map((e) => `${day(BX.t[e.d[0]])}(${e.d.length})`).join(' '));
  const V = H.map((h) => E.map((e) => e.d.map((j) => fw(j, k, h)))); OUT[k] = { E: E.map((e) => e.d.map((j) => BX.t[j])), V };
  H.forEach((h, hi) => { const row = B_.map(([a, b, nn]) => { const x = V[hi].map((v) => { const s = v.slice(a - 1, b).filter(isFinite); return s.length ? mean(s) : NaN; }).filter(isFinite); if (!x.length) return `${nn}: —`; const [lo, hi2] = boot(x); return `${nn}: ${sg(mean(x), 2)} [${sg(lo, 2)}…${sg(hi2, 2)}] n${x.length}`; }); lg(`рост ${h === 'до' ? 'до противоположной сделки' : h + ' дн'} | ${row.join(' | ')}`); });
  // внутри эпизода: последняя треть дней минус первая (только эпизоды ≥ 6 дней); и наклон ранга
  H.forEach((h, hi) => { const d = V[hi].map((v) => { const s = v.filter(isFinite); if (s.length < 6) return NaN; const m = Math.floor(s.length / 3); return mean(s.slice(-m)) - mean(s.slice(0, m)); }).filter(isFinite); if (d.length) { const [lo, hi2] = boot(d); lg(`  внутри эпизода, конец − начало, ${h}: ${sg(mean(d), 3)} [${sg(lo, 2)}…${sg(hi2, 2)}], плюс в ${d.filter((x) => x > 0).length} из ${d.length} эпизодов`); } });
}
require('fs').writeFileSync(Z.D + 'r1.json', JSON.stringify(OUT));
