/* c11 круг 1: воспроизведение основы и W15 на своём стенде; время прогона. */
const B = require('./c11_lib.js'); B.tee('r1');
const { pv, scl, stand, pf, mine, mineTxt, sg } = B;
let t0 = Date.now();
console.log(`чистая выборка: исключено ${B.CLEAN.excluded.length}; ${['sel','ex','rnd','n100'].map((g) => B.L.G[g].length).join('/')}`);
console.log('равенство C.mini+POLU = список 169 + polW: ' + B.N.eqCheck(['sel','ex','rnd','mine']).toExponential(2));
const b = B.pfBase(); console.log(`основа портфель: медиана ${B.PF.summ(b).med.toFixed(3)} p10 ${B.PF.summ(b).p10.toFixed(3)} [${(Date.now()-t0)/1000}s]`);
t0 = Date.now(); stand('combo8 (сам с собой)', pv()); console.log(`[${(Date.now()-t0)/1000}s]`);
t0 = Date.now(); const W15 = pv({ wick: { lv: scl(1.5) } }); stand('W15', W15); console.log(`[${(Date.now()-t0)/1000}s]`);
t0 = Date.now(); console.log('W15 ' + pf(W15).txt + ` [${(Date.now()-t0)/1000}s]`);
console.log('W15 монеты: ' + mineTxt(mine(W15)));
