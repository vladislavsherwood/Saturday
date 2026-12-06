/* c17 круги 6–7 (подбор). Круг 6: множитель ×2 при d30 BTC (SMA30) < −x только у части семей (6 вариантов).
   Круг 7: новое правило продажи по d30 BTC без других условий — продать f позиции при d30 < −x, в конце списка (срабатывает, только если не сработало другое правило) (4 варианта). */
const B = require('./c17_lib.js'); B.tee('r6');
const { dm, tuneOnly, C, F75p, P, PF } = B; let n = 0;
const FS = [['страх', ['fear']], ['кроме страха', ['fund', 'qt', 'top', 'pump', 'alt', 'euph']], ['памп/вершина/эйф', ['pump', 'top', 'euph', 'alt']]];
for (const lo of [0.15, 0.175]) for (const [nm, fam] of FS) { tuneOnly(`<−${lo * 100}% ×2 только ${nm}`, dm({ lo, kLo: 2, fam })); n++; }
// индикатор d30 BTC на всех монетах стенда и портфеля
const seen = new Set(); const add = (X) => { if (seen.has(X)) return; seen.add(X); X.ind.c17_bd30 = B.dser(X, { src: 'btc' }); };
const G = P.load(); for (const g in G) for (const X of G[g]) add(X); for (const k in C.BY) add(C.BY[k]); add(PF.LIT); for (const u of PF.USER) add(u.X);
for (const lo of [0.15, 0.2]) for (const f of [0.1, 0.25]) { const S = { ...C.mini, rules: [...C.mini.rules, { act: -f, conds: [{ ind: 'c17_bd30', op: '<', v: -lo }], f: 'd30' }] };
  tuneOnly(`новое правило: d30 < −${lo * 100}% → продать ${f * 100}%`, F75p, { S }); n++; }
console.log('вариантов:', n);
