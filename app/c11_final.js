/* c11: итоговые числа F75p против combo8 (стенд, монеты и портфель пользователя, доход на резерв отдельной строкой). */
const B = require('./c11_lib.js'); B.tee('final');
const CA = require('./c11_cands.js'); const F = CA.ALL.F75p; const { sg } = B;
const r = B.stand('F75p', F, { quiet: true }); const { BS } = B.P.baseline();
console.log('медианы к DCA, % (combo8 → F75p): ' + ['sel', 'ex', 'rnd'].map((g) => `${g} ${Math.round(BS[g].all.med)} → ${Math.round(r.RS[g].all.med)}`).join(', ') + `; 100н медиана ${Math.round(r.N.b1.n100.all.med)} → ${Math.round(r.N.s1.n100.all.med)}`);
console.log(r.line);
console.log('\nмонеты пользователя, % к DCA (вся история, худший сдвиг 0/1): combo8 → F75p (Δ лога)');
for (const m of B.mine(F)) console.log(`${m.nm.padEnd(9)} ${Math.round(m.a)} → ${Math.round(m.b)} (${sg(m.d)})`);
const p = B.pf(F); console.log('\n' + p.txt + ` | итог медианного старта ×${Math.exp(p.abs.med).toFixed(2)} вложенного (combo8 ×${Math.exp(p.abs.med - p.med).toFixed(2)})`);
for (const y of [0.04, 0.07]) { const Y0 = B.yieldPol(B.POLU, y), py0 = B.pf(Y0), py = B.pf(B.yieldPol(F, y), { base: Y0 }); console.log(`доход на резерв ${y * 100}% (отдельно, не в цель): combo8 ${sg(py0.med)}; F75p с доходом к combo8 с доходом ${py.txt}`); }
