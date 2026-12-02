/* c10c: правила разлоков поверх combo8 (круги 4–8). node c10c_rs.js <набор> — наборы ниже.
   Решение по дню j (вчера/позавчера, как в стенде). Индикаторы ul_* — c10c_lib.js. UNIT = 10 (взнос дня).
   A  «перед разлоком без докупок»: за N дн до клиффа ≥ thr — покупки правил только взносом (a > 1 → 1), ловушка для фитилей выключена;
   A2 «копить взнос»: то же + взнос дня откладывается (продаётся обратно) и тратится в первый день после клиффа;
   B  «после разлока докупить»: в первый день после клиффа ≥ thr — доля x резерва в монету;
   C  «продать перед разлоком, откупить после»: за N дн до клиффа ≥ thr — продать долю s позиции, в первый день после клиффа — откупить на всю выручку;
   D  «навес»: продажи правил × m при росте разлоченного за 90 дн > x%, покупки из резерва × 1/m;
   E  продажи правил × m за N дн до клиффа ≥ thr.
   Плацебо: SHIFT=±дн сдвигает календарь (те же правила по ложным датам). */
const R = require('./c10c_rules.js');
const { N, K, ON, evalRule, mkPol, setOff, setFrom, EPS, T } = R;
const UNIT = 10;
const buy = K.buy, sell = K.sell;
// индикатор с плацебо-сдвигом: значение дня j + sh (берём индикатор с другого дня того же ряда — ложная дата)
const SH = +process.env.SHIFT || 0;
const at = (X, k, j) => { const a = X.ind[k], q = j + SH; return q >= 0 && q < a.length ? a[q] : NaN; };
const pre = (X, j, N_, thr) => ON(X, j) && at(X, 'ul_nx' + N_, j) >= thr; // клифф ≥ thr в ближайшие N дн
const post = (X, j, thr, w = 7) => ON(X, j) && at(X, 'ul_pv' + w, j) >= thr; // клифф ≥ thr был за последние w дн
const A = (N_, thr, acc = false) => () => mkPol({
  extra: (ctx, f, a) => (a > 1 && pre(ctx.X, ctx.j, N_, thr) ? 1 : a),
  wickMult: (ctx) => (pre(ctx.X, ctx.j, N_, thr) ? 0 : 1),
  trade: acc ? (ctx) => { const { X, j, a, s } = ctx; s.acc = s.acc || 0;
    if (pre(X, j, N_, thr) && a > 0 && a <= 1 && ctx.units * ctx.p > UNIT) { s.acc += UNIT; return -UNIT; }
    if (s.acc > 0 && !pre(X, j, N_, thr)) { const v = s.acc; s.acc = 0; return v; } return 0; } : null,
});
const B = (thr, x, w = 7) => () => mkPol({ trade: (ctx) => { const { X, j, s, i } = ctx; if (post(X, j, thr, w) && !(s.last >= i - w)) { s.last = i; return x * ctx.cash; } return 0; } });
const Cf = (N_, thr, sh) => () => mkPol({ trade: (ctx) => { const { X, j, s, p } = ctx; s.got = s.got || 0;
  if (pre(X, j, N_, thr)) { if (!s.on) { s.on = 1; const u = sh * ctx.units; if (u > 0) { s.got += u * p * 0.999; return -u * p; } } return 0; }
  if (s.on) { s.on = 0; const v = s.got; s.got = 0; return v; } return 0; } });
const D = (h, x, m) => () => mkPol({ extra: (ctx, f, a) => { const { X, j } = ctx; if (!(ON(X, j) && at(X, 'ul_ov' + h, j) > x)) return a; return a < 0 ? sell(a, m) : a > 1 ? buy(a, 1 / m) : a; } });
const Ef = (N_, thr, m) => () => mkPol({ extra: (ctx, f, a) => (a < 0 && pre(ctx.X, ctx.j, N_, thr) ? sell(a, m) : a) });
const SETS = {
  r4: () => { for (const thr of [2, 5, 10]) for (const n of [7, 14, 30]) evalRule(`A без докупок N${n} ≥${thr}%`, A(n, thr));
    for (const thr of [2, 5]) for (const n of [7, 14, 30]) evalRule(`A2 копить взнос N${n} ≥${thr}%`, A(n, thr, true)); },
  r5: () => { for (const thr of [2, 5, 10]) for (const x of [0.1, 0.25]) for (const w of [7, 14]) evalRule(`B после клиффа ≥${thr}% ${x * 100}% резерва (окно ${w})`, B(thr, x, w)); },
  r6: () => { for (const thr of [2, 5, 10]) for (const n of [7, 14, 30]) for (const s of [0.1, 0.25]) evalRule(`C продать ${s * 100}% за ${n} дн ≥${thr}%`, Cf(n, thr, s)); },
  r7: () => { for (const h of [90, 180]) for (const x of h === 90 ? [5, 10, 20] : [10, 20, 40]) for (const m of [1.5, 2]) evalRule(`D навес ${h} > ${x}% ×${m}`, D(h, x, m));
    for (const thr of [5, 10]) for (const n of [14, 30]) evalRule(`E продажи ×2 за ${n} дн ≥${thr}%`, Ef(n, thr, 2)); },
};
module.exports = { A, B, Cf, D, Ef, SETS };
// круг 8: контроль для D/E — то же усиление продаж без расписания (всегда / молодые монеты), плацебо-сдвиги дат
const Dall = (m, cond) => () => mkPol({ extra: (ctx, f, a) => { const { X, j } = ctx; if (!(ON(X, j) && cond(X, j))) return a; return a < 0 ? sell(a, m) : a > 1 ? buy(a, 1 / m) : a; } });
SETS.r8 = () => {
  evalRule('контроль: продажи ×1,5 / покупки ×⅔ всегда', Dall(1.5, () => true));
  evalRule('контроль: то же при возрасте < 730 дн', Dall(1.5, (X, j) => X.ind.age[j] < 730));
  evalRule('контроль: то же при есть расписание', Dall(1.5, (X, j) => X.ind.ul_has[j] > 0));
  evalRule('контроль: то же при rel180 < 0 (слабее BTC)', Dall(1.5, (X, j) => X.ind.rel180[j] < 0));
  evalRule('D навес 180 > 10% ×1,5 (повтор)', D(180, 10, 1.5));
  evalRule('D навес 90 > 10% ×1,5 (повтор)', D(90, 10, 1.5));
  evalRule('D: только продажи ×1,5 (навес 180 > 10%)', () => mkPol({ extra: (ctx, f, a) => (a < 0 && ON(ctx.X, ctx.j) && at(ctx.X, 'ul_ov180', ctx.j) > 10 ? sell(a, 1.5) : a) }));
  evalRule('D: только покупки ×⅔ (навес 180 > 10%)', () => mkPol({ extra: (ctx, f, a) => (a > 1 && ON(ctx.X, ctx.j) && at(ctx.X, 'ul_ov180', ctx.j) > 10 ? buy(a, 1 / 1.5) : a) }));
};
SETS.r8p = () => { evalRule('D навес 180 > 10% ×1,5', D(180, 10, 1.5)); evalRule('D навес 90 > 10% ×1,5', D(90, 10, 1.5)); evalRule('E продажи ×2 за 30 дн ≥5%', Ef(30, 5, 2)); evalRule('C продать 25% за 7 дн ≥10%', Cf(7, 10, 0.25)); };
if (require.main === module) {
  const nm = process.argv[2]; N.tee('rs_' + nm + (SH ? '_sh' + SH : ''));
  console.log(`монет с расписанием (чистых, без BTC): ${R.COINS.length}; плацебо-сдвиг ${SH} дн`);
  SETS[nm]();
}
