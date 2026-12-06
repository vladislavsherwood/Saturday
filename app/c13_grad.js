/* c13: постепенные покупки из резерва (pol.grad в c11_px.js) поверх combo8 и combo8 + F75p.
   cap — доля резерва в день; days — сколько дней добирать остаток (0 — остаток не добирается, остаётся в резерве); from: 'day' — от резерва дня, 'start' — от резерва на начало очереди.
   Строка scr: подбор (Δ отбора, h1) | доход, строгая экз+50, 100н, h2 | портфель пользователя к combo8. Запуск: node c13_grad.js */
const B = require('./c11_lib.js'); B.tee('c13_grad');
const CA = require('./c11_cands.js');
const g = (base, o) => ({ ...base, grad: o });
const V = { 'combo8': B.POLU, 'combo8 + F75p': CA.ALL.F75p };
console.log('проверка: grad с cap 1 и days 0 = без grad');
{ const a = B.pf(g(B.POLU, { cap: 1e9, days: 0 })); console.log('  портфель Δ', a.med.toFixed(4)); }
for (const [bn, base] of Object.entries(V)) {
  console.log(`\n=== основа: ${bn} ===`);
  if (bn !== 'combo8') B.scr(bn, base);
  for (const from of ['day', 'start']) for (const cap of [0.1, 0.2, 0.33, 0.5]) for (const days of [0, 10, 30]) {
    if (from === 'start' && days === 0) continue;
    B.scr(`${bn.slice(0, 9)} cap ${cap} ${from === 'day' ? 'дн' : 'нач'} добор ${days}`, g(base, { cap, days, from }));
  }
  B.scr(`${bn.slice(0, 9)} cap 0.2 нач добор 30 sellClear`, g(base, { cap: 0.2, days: 30, from: 'start', sellClear: 1 }));
}
