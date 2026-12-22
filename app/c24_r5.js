/* c24 круг 5: проверка записанных точек Т1–Т3, У1–У3; соседи; без одного эпизода. */
const Q = require('./c24_lib.js'), I = require('./c24_ind.js'), { gate } = require('./c24_r4.js'); const L = []; const add = (nm, o) => L.push({ nm, o });
const hot = (th, k = 'fund30') => (X, j) => I.p(X, k)[j] > th, act = (m) => (rs) => rs.map((r) => (m[r.id] != null ? { ...r, act: m[r.id] } : r));
const oi = (th = 0.5, m = 0, k) => gate([2], hot(th, k), m), lq = (m, v = 1) => gate([1], (X, j) => I.x(X, 'btc_sma200')[j] > v, m), both = (...f) => (a, c) => f.reduce((b, g) => g(b, c), a);
const U1 = { drop: [3, 4, 5], edit: act({ 8: 1.14 }) };
const PTS = { 'Т1 вынос OI при спокойном фандинге': { act: oi() }, 'Т2 = Т1 + У1': { ...U1, act: oi() }, 'Т3 = Т2 + обвал ×0,5': { ...U1, act: both(oi(), lq(0.5)) }, 'У1 паника из 3, слабая 14%': U1, 'У2 −4 −5': { drop: [4, 5] }, 'У3 −4 −5 −20': { drop: [4, 5, 20] } };
module.exports = { PTS, U1, oi, lq, both, act };
if (require.main === module) {
for (const k in PTS) add(k, PTS[k]);
for (const th of [0.33, 0.4, 0.6, 0.67]) add(`  Т1 сосед: порог ${th}`, { act: oi(th) }); for (const m of [0.25, 0.5]) add(`  Т1 сосед: ×${m}`, { act: oi(0.5, m) }); for (const k of ['br_sma200', 'rcap30']) add(`  Т1 другой признак: ${k}`, { act: oi(0.5, 0, k) });
for (const a of [1.12, 1.17, 1.2]) add(`  У1 сосед: слабая ${Math.round(100 * a - 100)}%`, { drop: [3, 4, 5], edit: act({ 8: a }) }); for (const m of [0, 0.25, 0.75]) add(`  Т3 сосед: обвал ×${m}`, { ...U1, act: both(oi(), lq(m)) });
for (const k of Object.keys(PTS).slice(0, 5)) for (const e in Q.EPS) add(`  ${k.slice(0, 2)} без ${e}`, { ...PTS[k], win: Q.EPS[e] });
Q.run('r5', L); }
