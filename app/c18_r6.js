/* c18, круг 6: «местное» преимущество условий (к безусловным дням ±180 и ±90 дн, горизонты 1 и 2 г) — отделяет выбор дня от выбора лет. Только подбор (user, sel; до 2021-07-01).
   node app/c18_r6.js; лог scratchpad/c18/r6.txt */
const L = require('./c18_lib.js'); L.tee('r6');
const { T, btcDD, btcSma, btcMvrv, fng, bInd, sigA, sigF, reserve, SETS, C } = L;
const CUT = T('2021-07-01'), BTCX = C.BY.BTC;
const panAny = (t, set) => SETS[set].some(({ X }) => /^pan/.test(sigF(X, t) || ''));
const COND = {
  ...Object.fromEntries([30, 50, 60, 70].map((x) => [`BTC −${x}% от макс.`, (t) => btcDD(t) > x])),
  ...Object.fromEntries([0.7, 0.8, 1.0].map((x) => [`BTC/SMA200 < ${x}`, (t) => btcSma(t, 200) < x])),
  ...Object.fromEntries([0.8, 0.9].map((x) => [`BTC/SMA50 < ${x}`, (t) => btcSma(t, 50) < x])),
  ...Object.fromEntries([1.0, 1.2, 1.5].map((x) => [`MVRV < ${x}`, (t) => btcMvrv(t) < x])),
  ...Object.fromEntries([10, 15, 20, 25].map((x) => [`страх < ${x}`, (t) => fng(t) < x])),
  ...Object.fromEntries([-30, -20, -10].map((x) => [`BTC 30д < ${x}%`, (t) => bInd('btcr30', t) < x])),
  ...Object.fromEntries([10, 20, 30].map((x) => [`BTC 30д > ${x}%`, (t) => bInd('btcr30', t) > x])),
  'combo8 покупает BTC': (t) => sigA(BTCX, t) > 1, 'combo8 продаёт BTC': (t) => sigA(BTCX, t) < 0,
  'паника у ≥ 1 монеты': panAny,
  ...Object.fromEntries([0.05, 0.2].map((x) => [`резерв < ${x * 100}%`, (t, set) => reserve(SETS[set], t).share < x])),
  'резерв > 30%': (t, set) => reserve(SETS[set], t).share > 0.3,
  'BTC −50% и резерв < 5%': (t, set) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05,
  'BTC −50% и BTC/SMA50 > 1': (t) => btcDD(t) > 50 && btcSma(t, 50) > 1,
  'BTC/SMA200 < 1 и BTC/SMA50 > 1': (t) => btcSma(t, 200) < 1 && btcSma(t, 50) > 1,
};
let nv = 0; const M = { user: L.allEv('user', 'res'), sel: L.allEv('sel', 'res') };
for (const [nm, f] of Object.entries(COND)) { nv++;
  const cells = []; for (const set of ['user', 'sel']) for (const [k, w] of [[1, 180], [1, 90], [0, 180]]) { const r = L.local(M[set], (t) => f(t, set), k, w, -Infinity, CUT); cells.push(r.n ? `${set} ${k + 1}г±${w}: ×${Math.exp(r.med).toFixed(2)} (${(100 * r.up).toFixed(0)}%)` : `${set} n0`); }
  console.log(`${nm.padEnd(30)} ${cells.join(' | ')}`); }
console.log(`вариантов: ${nv}`);
