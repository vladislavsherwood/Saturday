/* c11 круг 4: «разнести ловушку во времени» — три ловушки с фазами 0/1/2 (раз в 3 дня), каждая с 1/3 доли; общий размер ×1 (контроль) / ×1,25 / ×1,5 / ×1,75. */
const B = require('./c11_lib.js'); B.tee('r4');
const { pv, scl, scr, sg } = B; const W0 = B.W0;
console.log('подмена движка: ' + (require('./panicx_sim.js') === require('./c11_px.js')));
// проверка: основная ловушка пустая + wickX = [W0] равно combo8
const chk = pv({ wick: { lv: scl(0) }, wickX: [{ ...W0 }] });
let mx = 0; for (const g of ['sel', 'ex', 'rnd', 'mine']) for (const X of B.L.G[g]) for (const lag of [0, 1]) { const a = B.P.edge(X, B.C.mini, lag, 'full', false, B.POLU).e, b = B.P.edge(X, B.C.mini, lag, 'full', false, chk).e; mx = Math.max(mx, Math.abs(B.L1(a) - B.L1(b))); }
const pc = B.pf(chk); console.log(`проверка wickX = основной ловушке: стенд ${mx.toExponential(2)}, портфель Δ ${pc.med.toExponential(2)}`);
const st = (m, ph = [0, 1, 2]) => { const lv = scl(m / ph.length); return pv({ wick: { lv, phase: ph[0] }, wickX: ph.slice(1).map((p) => ({ ...W0, lv, phase: p })) }); };
for (const m of [1, 1.25, 1.5, 1.75, 2]) scr(`3 фазы, ×${m}`, st(m), { w: 16 });
for (const m of [1.5]) scr(`фазы 0/1 (раз в 3), ×${m}`, st(m, [0, 1]), { w: 16 });
// контроль фазы одной ловушки: W15 с фазой 1 / 2
for (const ph of [1, 2]) scr(`W15 фаза ${ph}`, pv({ wick: { lv: scl(1.5), phase: ph } }), { w: 16 });
for (const ph of [1, 2]) scr(`combo8 фаза ${ph}`, pv({ wick: { phase: ph } }), { w: 16 });
