/* c11 круг 3: доход на резерв (USDT ≈ 7% годовых) — бухгалтерия и меняет ли он выбор (доли ловушки). */
const B = require('./c11_lib.js'); B.tee('r3');
const { pv, scl, sg, PF } = B; const lv = B.W0.lv;
const M = (a, b, c) => pv({ wick: { lv: [[lv[0][0], lv[0][1] * a], [lv[1][0], lv[1][1] * b], [lv[2][0], lv[2][1] * c]] } });
// проверка: копия портфеля без дохода = c9n
const a = PF.summ(PF.evalPort(PF.USER, null, { pol: B.POLU })), b = PF.summ(B.pfBase());
console.log(`проверка c11_port = c9n_port: ${a.med.toFixed(6)} / ${b.med.toFixed(6)}`);
for (const r of [0.04, 0.07]) {
  const Y0 = B.yieldPol(B.POLU, r), py = B.pf(Y0);
  console.log(`\nдоход ${r * 100}%: combo8 портфель ${py.txt}`);
  for (const [nm, m] of [['W15', [1.5, 1.5, 1.5]], ['1,5/1/1,5', [1.5, 1, 1.5]], ['×0,75', [0.75, 0.75, 0.75]], ['2/2/2', [2, 2, 2]]]) {
    const p = M(...m), x = B.pf(p), y = B.pf(B.yieldPol(p, r), { base: Y0 });
    console.log(`${nm.padEnd(10)} без дохода: ${x.txt} || с доходом ${r * 100}% (к combo8 с доходом): ${y.txt}`);
  }
  // стенд: доход меняет выбор? (Δ дохода стенда к combo8 с тем же доходом)
  B.P.setBaseline(B.N.C8, B.yieldPol(B.C.polW, r));
  for (const [nm, m] of [['W15', [1.5, 1.5, 1.5]], ['1,5/1/1,5', [1.5, 1, 1.5]], ['×0,75', [0.75, 0.75, 0.75]]]) B.stand(`${nm} (стенд, доход ${r * 100}%)`, B.yieldPol(M(...m), r));
  B.P.setBaseline(B.N.C8, B.C.polW);
}
