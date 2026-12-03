/* c11: «только лесенки» — покупки сверх взноса только лимитными лесенками на фитиль, продажи combo8 как обычно.
   V1 — взнос покупается каждый день (DCA), все правила покупки (act > 1, паника, отложенный долг) → 1; лесенки F75p (основная + 2 доп.).
   V2 — взнос не покупается (уходит в резерв), покупки только лесенками; продажи как обычно. ×m — доли лесенок умножены на m.
   Сравнение с combo8 и F75p: стенд (медианы к DCA по группам), монеты пользователя, портфель пользователя.
   Запуск: node c11_ladonly.js [stand] */
const B = require('./c11_lib.js'); B.tee('ladonly');
const CA = require('./c11_cands.js'); const { C, POLU, sg, L1 } = B;
const S0 = C.mini, SV2 = { ...S0, base: 1e-6 };

// политика «лесенки без правил покупки»: доля правила > 1 → 1 (V1) или → 1e-6 (V2); продажи (a < 0) без изменений
const lad = (pol, v2) => ({ ...pol, buy: null, release: null, extra: null,
  c7_act: (ctx) => { const a = pol.c7_act ? pol.c7_act(ctx) : ctx.a; return a < 0 ? a : v2 ? 1e-6 : Math.min(a, 1); } });
const F = (m) => CA.F(0.75 * m, {}, B.scl(m));
const V = {
  'V1 лесенки F75p': [lad(CA.ALL.F75p, 0), S0],
  'V1 лесенки ×2': [lad(F(2), 0), S0],
  'V2 лесенки F75p': [lad(CA.ALL.F75p, 1), SV2],
  'V2 лесенки ×2': [lad(F(2), 1), SV2],
  'V2 лесенки ×3': [lad(F(3), 1), SV2],
  'V0 только продажи (без лесенок)': [lad(B.pv({ wick: null }), 0), S0],
};
const all = { 'F75p (текущий кандидат)': [CA.ALL.F75p, S0], ...V };
console.log('портфель пользователя к combo8 (старты раз в 30 дн, худший сдвиг 0/1):');
for (const [nm, [pol, S]] of Object.entries(all)) { const p = B.pf(pol, { S }); console.log(`${nm.padEnd(34)} ${p.txt} | итог медианного старта ×${Math.exp(p.abs.med).toFixed(2)}`); }
console.log('\nмонеты пользователя, Δ лога к combo8 (вся история, худший сдвиг):');
for (const [nm, [pol, S]] of Object.entries(all)) console.log(`${nm.padEnd(34)} ${B.mineTxt(B.mine(pol, S))}`);
if (process.argv[2] === 'stand') {
  const { BS } = B.P.baseline();
  console.log('\nстенд: медианы % к DCA (combo8 → вариант)');
  for (const [nm, [pol, S]] of Object.entries(all)) { const r = C.run(nm, S, pol, { quiet: true });
    console.log(`${nm.padEnd(34)} ` + ['sel', 'ex', 'rnd'].map((g) => `${g} ${Math.round(BS[g].all.med)}→${Math.round(r.RS[g].all.med)}`).join(', ') + ` | доход к combo8 ${sg(r.dseg.all)} (к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)})`); }
}
