/* c11 круг 13: полная проверка кандидата F75p (лесенка combo8 + доп. лесенки фаз 1/2, доли ×0,75, protect).
   Части: без эпизодов, плато (доля, уровни), устойчивость к фазе основной лесенки, монеты пользователя, 30 случайных портфелей. */
const B = require('./c11_lib.js'); B.tee('r13');
const { pv, scl, scr, sg, T } = B; const W0 = B.W0;
const X3 = (s, o = {}, lv = W0.lv, phs = [1, 2]) => phs.map((ph) => ({ ...W0, lv: lv.map(([k, f]) => [k, +(f * s).toFixed(6)]), every: 3, phase: ph, pan: 'protect', ...o }));
const F = (s, o = {}, lv, mainPh = 0) => { const phs = [0, 1, 2].filter((p) => p !== mainPh); return pv({ wick: { phase: mainPh }, wickX: X3(s, o, lv, phs) }); };
const F75p = F(0.75);
console.log('=== кандидат ==='); const c = scr('F75p', F75p, { w: 30 });
console.log('\n=== без эпизода (доп. лесенки выключены в окне) ===');
for (const [e, [a, b]] of Object.entries(B.EPS)) { const ta = T(a), tb = T(b); scr(`F75p без ${e}`, F(0.75, { mult: (X, j) => (X.ind.t[j] >= ta && X.ind.t[j] <= tb ? 0 : 1) }), { w: 30 }); }
console.log('\n=== плато ===');
for (const s of [0.6, 0.9]) scr(`F s${s} protect`, F(s), { w: 30 });
scr('F75p уровни −20/−35/−50', F(0.75, {}, [[0.2, 0.15], [0.35, 0.25], [0.5, 0.35]]), { w: 30 });
scr('F75p уровни −30/−45/−65', F(0.75, {}, [[0.3, 0.15], [0.45, 0.25], [0.65, 0.35]]), { w: 30 });
scr('F75p без protect', pv({ wickX: X3(0.75, { pan: undefined }) }), { w: 30 });
console.log('\n=== устойчивость к фазе основной лесенки: основа — combo8 с фазой k, кандидат — она же + доп. лесенки в двух других фазах ===');
for (const k of [1, 2]) {
  const base = pv({ wick: { phase: k } }); B.P.setBaseline(B.N.C8, { ...B.C.polW, wick: { ...B.C.polW.wick, phase: k } });
  const r = B.stand(`фаза ${k}: +доп.`, F(0.75, {}, undefined, k), { quiet: true }); const p = B.pf(F(0.75, {}, undefined, k), { base });
  console.log(`основная лесенка в фазе ${k}: ${r.line}\n   ${p.txt}`);
}
B.P.setBaseline(B.N.C8, B.C.polW);
console.log('\n=== монеты пользователя (лог к DCA, худший сдвиг; Δ к combo8) ===');
console.log(B.mineTxt(B.mine(F75p)));
console.log('\n=== 30 случайных портфелей чистых монет (c9n, seed 9) ===');
const RP = B.PF.randPorts(30, 9, true), dm = [], dp = [];
for (const pt of RP) { const a = B.PF.summ(B.evalPort(pt, null, { pol: B.POLU, h1: false })), x = B.PF.summ(B.evalPort(pt, null, { pol: F75p, h1: false })); dm.push(x.med - a.med); dp.push(x.p10 - a.p10); }
console.log(`Δ медианы: ср ${sg(dm.reduce((a, v) => a + v, 0) / dm.length)}, медиана ${sg(B.PF.q(dm, 0.5))}, лучше/хуже ${dm.filter((v) => v > 0).length}/${dm.filter((v) => v < 0).length}, худшие 10% ${sg(B.PF.q(dm, 0.1))}; Δ p10 ср ${sg(dp.reduce((a, v) => a + v, 0) / dp.length)}, худшие 10% ${sg(B.PF.q(dp, 0.1))}`);
