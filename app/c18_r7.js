/* c18, круг 7: проверка «местного» преимущества (к дням без условия в ±180 / ±90 дн) у точек, выбранных на подборе круга 6: B1 combo8 покупает BTC, B2 резерв < 5%, B3 паника у ≥ 1 монеты,
   B4 BTC −50% и резерв < 5%; и A (BTC 30д > 20%). Проверка: портфель с 07.2021 и все дни, ex, rnd, n100; формальный порог для B2–B4. node app/c18_r7.js; лог scratchpad/c18/r7.txt */
const L = require('./c18_lib.js'); L.tee('r7'); const K = require('./c18_chk.js');
const { T, btcDD, bInd, sigA, sigF, reserve, SETS, C } = L;
const CUT = T('2021-07-01'), BTCX = C.BY.BTC;
const PTS = {
  'A: BTC 30д > 20%': (t) => bInd('btcr30', t) > 20,
  'B1: combo8 покупает BTC': (t) => sigA(BTCX, t) > 1,
  'B2: резерв < 5%': (t, set) => reserve(SETS[set], t).share < 0.05,
  'B3: паника у ≥ 1 монеты': (t, set) => SETS[set].some(({ X }) => /^pan/.test(sigF(X, t) || '')),
  'B4: BTC −50% и резерв < 5%': (t, set) => btcDD(t) > 50 && reserve(SETS[set], t).share < 0.05,
};
let nv = 0;
for (const [nm, f] of Object.entries(PTS)) { nv++; console.log(`=== ${nm} — местное преимущество (лог-медиана к дням без условия → ×, доля дней лучше)`);
  for (const [set, a, b] of [['user', -Infinity, CUT], ['sel', -Infinity, CUT], ['user', CUT, Infinity], ['user', -Infinity, Infinity], ['ex', -Infinity, Infinity], ['rnd', -Infinity, Infinity], ['n100', -Infinity, Infinity]]) {
    const M = L.allEv(set, 'res'), c = (t) => f(t, set);
    const cells = [[1, 180], [1, 90], [0, 180], [2, 180]].map(([k, w]) => { const r = L.local(M, c, k, w, a, b); return r.n ? `${k + 1}г±${w} ×${Math.exp(r.med).toFixed(2)} (${(100 * r.up).toFixed(0)}%, n ${r.n})` : `${k + 1}г±${w} —`; });
    console.log(`  ${set.padEnd(5)} ${a === -Infinity ? (b === Infinity ? 'все     ' : 'до 07.21') : 'с 07.21 '} ${cells.join(' | ')}`); } }
for (const nm of ['B2: резерв < 5%', 'B3: паника у ≥ 1 монеты', 'B4: BTC −50% и резерв < 5%']) K.chk(nm, PTS[nm], 'res', { lag1: false });
console.log(`вариантов: ${nv} (проверка, без подбора)`);
