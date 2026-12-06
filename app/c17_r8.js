/* c17 круг 8: полная проверка точки P (×2 при d30 BTC SMA30 < −17,5%) и 4 соседей; монеты пользователя; точность продаж P против основы. */
const B = require('./c17_lib.js'); B.tee('r8');
const { dm, scr, mine, mineTxt, F75p, sg } = B;
const P0 = dm({ lo: 0.175, kLo: 2 });
const V = [['P: <−17,5% ×2', P0], ['сосед <−15% ×2', dm({ lo: 0.15, kLo: 2 })], ['сосед <−20% ×2', dm({ lo: 0.2, kLo: 2 })], ['сосед <−17,5% ×1,5', dm({ lo: 0.175, kLo: 1.5 })], ['сосед <−17,5% ×3', dm({ lo: 0.175, kLo: 3 })]];
for (const [nm, p] of V) { const x = scr(nm, p, { w: 22 }); if (nm.startsWith('P')) console.log('   ', x.r.line); }
console.log('монеты пользователя (P, лог к DCA, Δ к основе):', mineTxt(mine(P0)));
for (const [nm, gs] of [['отбор', ['sel']], ['экз+50+100н', ['ex', 'rnd', 'n100']], ['монеты польз.', ['mine']]]) {
  const a = B.sellsOf(F75p, gs), b = B.sellsOf(P0, gs);
  console.log(`точность ${nm}: основа ${B.accTxt(B.acc(a))}`);
  console.log(`точность ${nm}: P      ${B.accTxt(B.acc(b))}`);
  console.log(`точность ${nm}: P, продажи при d30 < −17,5% ${B.accTxt(B.acc(b.filter((s) => s.d < -0.175)))}; основа там же ${B.accTxt(B.acc(a.filter((s) => s.d < -0.175)))}`);
}
