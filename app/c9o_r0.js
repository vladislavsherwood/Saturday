/* c9o, круг 0: воспроизведение — мини + политика(P0) = combo8 списком; компилятор(P0) = мини; отчёт и метрики эффективности combo8. Лог scratchpad/c9o/r0.txt */
const Q = require('./c9o_lib.js');
Q.tee('r0');
let t = Date.now();
const e = Q.eq(Q.P0, ['sel', 'ex', 'rnd', 'n100', 'mine'], Q.S8, Q.polW);
console.log(`компилятор(P0): ${e.list} правил (combo8 списком ${Q.S8.rules.length}); расхождение список↔мини ${e.mx.toExponential(2)}; combo8↔мини(P0) ${e.mx2.toExponential(2)} (${((Date.now() - t) / 1000).toFixed(1)} с)`);
t = Date.now(); const j = Q.JP(Q.P0); console.log(`подбор (отбор h1) P0 к combo8: J ${Q.sg(j.j)} ${j.u}/${j.d} (${((Date.now() - t) / 1000).toFixed(2)} с)`);
t = Date.now(); const h = Q.holdP(Q.P0); console.log('P0 к combo8:', h.s, `(${((Date.now() - t) / 1000).toFixed(1)} с)`);
const B = Q.base(); console.log('combo8 медианы отбор/экз/50сл/100н:', ['sel', 'ex', 'rnd', 'n100'].map((g) => Math.round(B.RS[g].all.med)).join(' / '));
console.log('combo8 подбор (отбор h1) по монетам:', Q.G.sel.map((X, i) => `${X.name} ${Math.round(B.tune[i])}`).join(', '));
t = Date.now(); const ef = Q.eff(Q.S8, Q.polW); console.log('эффективность combo8 (81 + 100н, сдвиг 0):', Q.effTxt(ef), `(${((Date.now() - t) / 1000).toFixed(1)} с)`);
const e2 = Q.eff(Q.miniOf(Q.P0), Q.polOf(Q.P0)); console.log('эффективность мини(P0):', Q.effTxt(e2));
