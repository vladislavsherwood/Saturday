/* c19 круг 5: combo8 — покупки дней страха в момент каскада BTC (поправка цены), сетка: детектор × только часы США × задержка 1 ч × порог страха × дни правил/все дни.
   Строка scr (c11_lib): подбор (отб, h1, пф-h1) | доход, строгая экз+50, 100н, h2 | ПФ (портфель пользователя, Δ лога к combo8). Плюс потолок (минимум дня) и «открытие». Лог scratchpad/c19/r5.txt */
const { B, bpx, tee, RAT } = require('./c19_c8.js'); tee('r5');
const base = process.argv[2] === 'F75p' ? require('./c11_cands.js').ALL.F75p : B.POLU;
console.log('основа', process.argv[2] || 'combo8', '| ключей поправок', Object.keys(RAT).length);
const ceil = (th, k) => ({ ...base, bpx: ({ X, i, j, a }) => (a > 1 && X.ind.fng[j] < th ? (k === 'low' ? X.l[i] / X.c[i] : X.c[i - 1] / X.c[i]) : 1) });
let nv = 0;
for (const th of [10, 16, 21, 26]) {
  console.log(`\n=== страх накануне < ${th} ===`);
  B.scr(`потолок: минимум дня`, ceil(th, 'low')); B.scr(`база: открытие дня`, ceil(th, 'open')); nv += 2;
  for (const key of Object.keys(RAT)) {
    B.scr(`${key} правила`, bpx(base, key, { th })); nv++;
    if (!/_us|_d12/.test(key)) { B.scr(`${key} все дни`, bpx(base, key, { th, mode: 'all' })); nv++; }
  }
}
console.log('вариантов', nv);
