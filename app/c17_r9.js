/* c17 круг 9: где работает P — эпизоды d30 BTC < −17,5% (даты, глубина, сколько продаж правил изменилось) и «без эпизода» (правка выключена в окне). */
const B = require('./c17_lib.js'); B.tee('r9');
const { dm, scr, F75p, P, C, T, sg } = B;
const d = B.bdev(30, 'sma'), T0 = B.N.K.T0, ds = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
const EP = []; let cur = null;
for (let i = 0; i < d.length; i++) { const t = T0 + i; if (t > T('2026-11-13')) break; if (d[i] < -0.175) { if (cur && t - cur.b <= 10) { cur.b = t; cur.min = Math.min(cur.min, d[i]); cur.n++; } else { cur = { a: t, b: t, min: d[i], n: 1 }; EP.push(cur); } } }
// изменённые продажи по эпизодам (все группы, сдвиг 0): сколько денег продано сверх основы
const G = P.load(); const P0 = dm({ lo: 0.175, kLo: 2 });
for (const e of EP) e.cnt = 0;
for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of G[g]) { const db = B.dser(X, { src: 'btc' }); const R = B.PT.compile(X, C.mini.rules);
  for (let j = 0; j < X.n; j++) if (db[j] < -0.175) { const q = require('./c17_port.js').decide(R, j); if (q >= 0) { const a = F75p.c7_act({ X, i: j + 1, j, a: R[q].act, q, r: R[q].r }); if (a < 0) { const e = EP.find((e) => X.ind.t[j] >= e.a && X.ind.t[j] <= e.b); if (e) e.cnt++; } } } }
console.log('эпизоды d30 BTC < −17,5% (2013…2026-11): ' + EP.map((e) => `${ds(e.a)}…${ds(e.b)} (${e.n} дн, мин ${(100 * e.min).toFixed(0)}%, продаж правил ${e.cnt})`).join('; '));
const W = { ...B.EPS, '2018': ['2018-01-01', '2018-12-31'], '2019': ['2019-01-01', '2019-12-31'] };
for (const [k, w] of Object.entries(W)) scr(`P без ${k}`, dm({ lo: 0.175, kLo: 2, win: w }), { w: 16 });
console.log('вариантов:', Object.keys(W).length);
