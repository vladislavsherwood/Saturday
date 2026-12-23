/* c30 круг 4в: сколько стоят найденные ошибки источников и сборщиков (по одной и вместе). Ряд правится, производные пересчитываются (c26_r3x.edit). Сравнение с базой: сдвиги 0/1, худший. */
const L = require('./c30_lib.js'); const { Q, book, cmp, fmt, USER, q, sg, day, avg } = L; const { edit, T0 } = require('./c26_r3x.js'); const lg = L.log('r4'); const fs = require('fs'); const T = Q.T;
const B = book(), run = (o) => book((X) => Q.dec(X, Q.P0, edit(X, typeof o === 'function' ? o(X) : o))); const X0 = USER[0].X;
const chg = (o) => { const R0 = Q.dec(X0, Q.P0), R1 = Q.dec(X0, Q.P0, edit(X0, typeof o === 'function' ? o(X0) : o)); let n = 0, f = []; for (let j = 0; j < X0.n; j++) if (X0.t[j] >= T('2020-09-01') && Math.abs(R0.a[j] - R1.a[j]) > 0.05) { n++; f.push(X0.t[j]); } return `дней с другой сделкой BTC ${n}${n ? ` (${day(f[0])}…${day(f[f.length - 1])})` : ''}`; };
const AR = JSON.parse(fs.readFileSync(L.D + 'arch.json')), at = new Map(AR.t.map((t, i) => [t, i])); const arch = (k) => (v, t) => { const i = at.get(t + T0); return i == null || AR[k][i] == null ? v : AR[k][i]; };
const lag1 = (v, t, j, a) => (j ? a[j - 1] : v), dom = (t) => +day(t + T0).slice(8), NaN_ = NaN; const from = (d0, f) => (v, t, j, a) => (t + T0 >= T(d0) ? f(v, t, j, a) : v);
// обновление раз в N дней: последнее известное ≤ 3 дней, дальше «нет данных»; фаза s
const upd = (N, s) => (v, t, j, a) => { const k = ((t + T0 + s) % N) + 1; return k <= 3 ? (j - k >= 0 ? a[j - k] : v) : NaN_; };
const V = {
  'архив OI переписан: новые значения OI': { oi: arch('oidd') }, 'архив переписан: OI и лонг/шорт': { oi: arch('oidd'), lsr: arch('lsr') },
  'OI и лонг/шорт всегда вчерашние (liq_data.py: «сегодня − 2 дня»)': { oi: lag1, lsr: lag1 }, 'то же, только с 2024 года': { oi: from('2024-01-01', lag1), lsr: from('2024-01-01', lag1) },
  'OI позавчерашний': { oi: (v, t, j, a) => (j > 1 ? a[j - 2] : v), lsr: (v, t, j, a) => (j > 1 ? a[j - 2] : v) },
  'фандинг пропадает с 25-го числа (Hyperliquid отдаёт 500 часов)': { fund: (v, t) => (dom(t) >= 25 ? NaN_ : v) },
  'фандинга нет никогда': { fund: () => NaN_ }, 'OI и лонг/шорт нет никогда': { oi: () => NaN_, lsr: () => NaN_ }, 'OI, лонг/шорт, фандинга нет никогда': { oi: () => NaN_, lsr: () => NaN_, fund: () => NaN_ }, 'то же с 2024 года': { oi: from('2024-01-01', () => NaN_), lsr: from('2024-01-01', () => NaN_), fund: from('2024-01-01', () => NaN_) },
  'страх застыл на неделю в каждом месяце': { fng: (v, t, j, a) => { const k = dom(t); return k > 7 && k <= 14 ? a[Math.max(0, j - (k - 7))] : v; } },
  'USDT нет в ответе 1 день из 20 (капитализация = 0)': (X) => { const u = X.ind.usdtd; const bad = (t) => Q.rng(t)() < 0.05; return { othd: (v, t, j) => (bad(t) ? v + u[j] : v) }; }, 'ETH нет в ответе 1 день из 20': (X) => { const bad = (t) => Q.rng(t + 5e5)() < 0.05; return { othd: (v, t) => (bad(t) ? v + 12 : v) }; },
  'MVRV нет никогда': { mvrv: () => NaN_ },
};
for (const [n, o] of Object.entries(V)) lg(`${n}: ${fmt(cmp(B, run(o)))} | ${chg(o)}`);
for (const N of [7, 14, 21]) { const rs = []; for (let s = 0; s < N; s += Math.ceil(N / 7)) rs.push(cmp(B, run({ oi: upd(N, s), lsr: upd(N, s), fund: upd(N, s) }))); lg(`файл деривативов обновляют раз в ${N} дней (среднее по фазам, ${rs.length}): Δмед ${sg(avg(rs, 'dm'))} | Δp10 ${sg(avg(rs, 'dp'))} | пай ${sg(avg(rs, 'pc'), 1)}% в год (худшая ${sg(Math.min(...rs.map((r) => r.pc)), 1)})`); }
{ const f = book((X) => Q.dec(X, Q.P0), undefined, { lags: [0] }); lg('проверка базы: ' + f.med.toFixed(3)); }
{ // что стоит решение «сразу после полуночи с вчерашним OI» против «в 8 утра со свежим» и «через сутки»
  const { h1, NM } = L; const pe = (X, h) => { const H = h1(NM(X)), a = new Float64Array(X.n); for (let i = 0; i < X.n; i++) { const m = X.t[i] * 864e5, b = H.at(m + 864e5), p = H.at(m + h * 36e5); a[i] = b > 0 && p > 0 ? (X.c[i] * p) / b : X.c[i]; } return a; }; const o1 = { lags: [0] }, B0 = book(undefined, undefined, o1); const st = (X) => Q.dec(X, Q.P0, edit(X, { oi: lag1, lsr: lag1 }));
  for (const [n, R, h] of [['01:00, OI вчерашний', st, 1], ['08:00, OI вчерашний (как в коде)', st, 8], ['08:00, OI свежий', undefined, 8], ['20:00, OI вчерашний', st, 20], ['20:00, OI свежий', undefined, 20], ['24 ч, OI вчерашний', st, 24]]) lg(`${n}: ${fmt(cmp(B0, book(R, (X) => ({ pe: pe(X, h) }), o1)))}`); }
