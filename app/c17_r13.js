/* c17 круг 13: полная проверка фильтра мелких продаж SF40 (точка записана до расчёта: th 40%, сброс при покупке) + соседи 35/45% + c15-порог 65%;
   монеты пользователя; без эпизодов (фильтр выключен в окне); точность продаж. */
const B = require('./c17_lib.js'); B.tee('r13');
const { scr, mine, mineTxt, F75p, T } = B;
const sf = (th, o = {}) => ({ ...F75p, sf: { th, reset: 'buy', ...o } });
const P1 = sf(0.4);
const V = [['SF40', P1], ['сосед SF35', sf(0.35)], ['сосед SF45', sf(0.45)], ['c15: SF65', sf(0.65)]];
for (const [nm, p] of V) { const x = scr(nm, p, { w: 14 }); if (nm === 'SF40') console.log('   ', x.r.line); }
console.log('монеты пользователя (SF40):', mineTxt(mine(P1)));
for (const [k, w] of Object.entries(B.EPS)) scr(`SF40 без ${k}`, sf(0.4, { win: [T(w[0]), T(w[1])] }), { w: 18 });
for (const [nm, gs] of [['отбор', ['sel']], ['экз+50+100н', ['ex', 'rnd', 'n100']], ['монеты польз.', ['mine']]]) {
  console.log(`точность ${nm}: основа ${B.accTxt(B.acc(B.sellsOf(F75p, gs)))}`);
  console.log(`точность ${nm}: SF40   ${B.accTxt(B.acc(B.sellsOf(P1, gs)))}`);
}
console.log('вариантов:', V.length + Object.keys(B.EPS).length);
