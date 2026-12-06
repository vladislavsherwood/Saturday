/* c14, круг 3: как держать и гасить доп. заём (мир 1, прибавка +0,5 к плечу семьи), только подбор. Погашение относится только к доп. займам (метка 'x'), базовое плечо — как в схеме (продажами).
   Формы: sell — продажами правил (доля долга = доля продажи); days N — лот гасится через N дн (резерв, затем монеты; cf false — сразу монетами);
   ret x — лот гасится продажей монет, когда закрытие ≥ цена займа × (1 + x); contrib — взнос дня гасит заём; res — весь резерв гасит заём. Лог scratchpad/c14/r3.txt */
const Q = require('./c14_lib.js'); Q.tee('r3');
const { F75p, FAM } = Q; Q.setBase(Q.W1);
const fam = (c) => FAM.get(c.r);
const FORMS = { sell: {}, 'days 30': { days: 30 }, 'days 90': { days: 90 }, 'days 180': { days: 180 }, 'days 90 монетами': { days: 90, cf: false }, 'ret +20%': { ret: 0.2, cf: false }, 'ret +50%': { ret: 0.5, cf: false }, contrib: { rep: 'contrib' }, res: { rep: 'res' } };
const FAMS = {
  rev: (lv) => Q.w1(F75p, { lev: lv, kx: (c) => (fam(c) === 'rev' ? 1.5 : 1) }),
  panU: (lv) => Q.w1(F75p, { lev: lv, kx: (c) => (fam(c) === 'panU' ? 1.5 : 1) }),
  dd50: (lv) => Q.w1(F75p, { lev: lv, kx: (c) => (c.a > 1 && c.X.ind.btcath[c.j] > 50 ? 1.5 : 1) }),
  wkx: (lv) => Q.w1(F75p, { lev: { ...lv, kwx: () => 1.5 } }),
};
let nv = 0;
for (const f in FAMS) for (const fm in FORMS) { const pol = FAMS[f](FORMS[fm]); const t = Q.tuneOnly(`${f} +0,5 | ${fm}`, pol, { quiet: true }); nv++; const ls = Q.levStats(pol, ['sel']); console.log(t.line + ` | ликв. ${ls.liq}, мин. запас ${ls.mn.toFixed(2)}`); }
console.log(`вариантов: ${nv}`);
