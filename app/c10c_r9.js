/* c10c, круг 9: «только продажи × m при навесе» — контроль (то же без расписания), плацебо-сдвиги, плато, дата D, без эпизодов. node c10c_r9.js a|b */
const R = require('./c10c_rules.js');
const { N, K, ON, evalRule, mkPol, setOff, setFrom, EPS } = R;
const part = process.argv[2] || 'a'; N.tee('r9' + part);
const ov = (X, j, h, sh = 0) => { const a = X.ind['ul_ov' + h], q = j + sh; return q >= 0 && q < a.length ? a[q] : NaN; };
const DS = (h, x, m, sh = 0) => () => mkPol({ extra: (ctx, f, a) => (a < 0 && ON(ctx.X, ctx.j) && ov(ctx.X, ctx.j, h, sh) > x ? K.sell(a, m) : a) });
const CS = (m, cond) => () => mkPol({ extra: (ctx, f, a) => (a < 0 && ON(ctx.X, ctx.j) && cond(ctx.X, ctx.j) ? K.sell(a, m) : a) });
if (part === 'a') {
  evalRule('контроль: продажи ×1,5 всегда', CS(1.5, () => true));
  evalRule('контроль: продажи ×1,5 при возрасте < 730 дн', CS(1.5, (X, j) => X.ind.age[j] < 730));
  evalRule('контроль: продажи ×1,5 при возрасте < 1095 дн', CS(1.5, (X, j) => X.ind.age[j] < 1095));
  for (const sh of [-180, -90, 90, 180]) evalRule(`плацебо: навес 180 > 10% ×1,5, даты сдвинуты на ${sh}`, DS(180, 10, 1.5, sh));
  for (const [h, x] of [[90, 5], [90, 10], [90, 20], [180, 5], [180, 10], [180, 20], [180, 40]]) for (const m of [1.25, 1.5, 2]) evalRule(`навес ${h} > ${x}% продажи ×${m}`, DS(h, x, m));
} else {
  const best = DS(180, 10, 1.5);
  for (const d of ['2023-01-01', '2024-07-01']) { R.setFrom(d); evalRule(`навес 180 > 10% ×1,5 только с ${d}`, best); evalRule(`контроль ×1,5 всегда только с ${d}`, CS(1.5, () => true)); }
  R.setFrom(null);
  for (const [nm, w] of Object.entries(EPS)) { R.setOff(w); evalRule(`навес 180 > 10% ×1,5 без ${nm}`, best, { parts: false }); }
  R.setOff(null);
}
