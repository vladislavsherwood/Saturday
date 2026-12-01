/* c8, круг 8: размер сделки от «уверенности» — сколько разных семей combo7 согласны в этот день (а не сумма отдельных признаков, как agent4a к3 / agent4b к2),
   конфликт семей (в день продажи совпадает и покупка ниже по списку), и размер от волатильности BTC (реализ. вол 30 дн, op_rv30).
   Лог scratchpad/c8/r8.txt */
const K = require('./c8_lib.js'), { C } = K;
K.tee('r8');
const RU = C.mini.rules;
const ok = (r, I, j) => r.conds.every((cd) => { const v = I[cd.ind][j]; return cd.op === '<' ? v < cd.v : v > cd.v; });
const SF = ['fear', 'fund', 'qt', 'top', 'pump', 'alt', 'euph'];
const nSell = (I, j) => { const s = new Set(); for (const r of RU) if (r.act < 0 && SF.includes(r.f) && ok(r, I, j)) s.add(r.f); return s.size; };
const nBuy = (I, j) => { let n = 0; for (const r of RU) if (r.f === 'buy' && ok(r, I, j)) n++; return n; };
const conflict = (I, j) => RU.some((r) => (r.f === 'rev' || r.f === 'b60' || r.f === 'buy') && ok(r, I, j));
const S = (test, m) => (ctx, f, a) => (a < 0 && SF.includes(f) && test(ctx.X.ind, ctx.j) ? (m === 0 ? 1e-6 : K.sell(a, m)) : a);
const B = (test, m) => (ctx, f, a) => (a > 1 && f === 'buy' && test(ctx.X.ind, ctx.j) ? K.buy(a, m) : a);
// частота: сколько дней продаж с 2+ / 3+ семьями
{ let d = [0, 0, 0, 0, 0]; for (const X of K.L.G.sel) for (let j = 0; j < X.n; j++) { const n = nSell(X.ind, j); if (n) d[Math.min(4, n)]++; } console.log('дни отбора по числу семей продаж, согласных в день: 1 —', d[1], ', 2 —', d[2], ', 3 —', d[3], ', 4+ —', d[4]); }
for (const k of [2, 3]) for (const m of [1.25, 1.5, 2]) K.run(`продажи ×${m}, если согласны ≥ ${k} семей`, K.pol(S((I, j) => nSell(I, j) >= k, m)));
for (const m of [0.75, 0.5]) K.run(`продажи ×${m}, если согласна одна семья`, K.pol(S((I, j) => nSell(I, j) === 1, m)));
for (const m of [0.5, 0]) K.run(`продажа ×${m || 'копить'} при конфликте (совпадает и покупка/разворот)`, K.pol(S(conflict, m)));
for (const k of [2, 3]) for (const m of [1.5, 2]) K.run(`покупки ×${m}, если совпадают ≥ ${k} правил покупки`, K.pol(B((I, j) => nBuy(I, j) >= k, m)));
K.run('покупки ×0,5, если совпадает одно правило покупки', K.pol(B((I, j) => nBuy(I, j) === 1, 0.5)));
const rv = (I, j) => I.op_rv30[j];
for (const t of [80, 100]) { K.run(`продажи ×0,5 при вол BTC > ${t}`, K.pol(S((I, j) => rv(I, j) > t, 0.5))); K.run(`покупки ×1,5 при вол BTC > ${t}`, K.pol(B((I, j) => rv(I, j) > t, 1.5))); }
for (const t of [30, 40]) K.run(`продажи ×1,5 при вол BTC < ${t}`, K.pol(S((I, j) => rv(I, j) < t, 1.5)));
