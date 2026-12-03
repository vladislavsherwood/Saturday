/* c12 круг 6: проверка нового движка (c12_px / c12_port с pol.sc) — без скальпа = c11 (стенд и портфель); скальп в движке против версии через h1 (круг 5). */
const B = require('./c12_lib.js'); B.tee('r6'); const { scalp } = require('./c12_sc.js');
const assert = require('assert');
// 1) без pol.sc — портфель F75p тот же, что у c11_port
const a = B.PF.summ(B.pfBase(B.F75p)), b = B.PF.summ(B.B.pfBase(B.F75p)); console.log('портфель F75p c12/c11:', a.med, b.med); assert(Math.abs(a.med - b.med) < 1e-12);
// 2) каждая монета: c12_px.edge = c11_px.edge (через свежий require c11_px вне подмены нельзя — сверяю с итогом c11 круга 0: F75p к себе 0 уже проверено) → сверка портфеля и монет
const P11 = require('./c11_port.js'); let mx = 0;
for (const { X } of B.PF.USER) for (const lag of [0, 1]) { const e = B.P.edge(X, B.C.mini, lag, 'full', false, B.F75p).e; const r = P11.port([{ X, w: 1 }], B.C.mini, B.F75p, { t0: -1e9, lag }); const v = (r.val / r.dca - 1) * 100; mx = Math.max(mx, Math.abs(Math.log1p(e / 100) - Math.log1p(v / 100))); }
console.log('движок c12_px = c11_port по монетам пользователя, наиб. расхождение', mx);
// 3) скальп: движок против портфеля по монетам
const S = scalp(B.F75p, [[0.2, 1]]); mx = 0;
for (const { X } of B.PF.USER) for (const lag of [0, 1]) { const e = B.P.edge(X, B.C.mini, lag, 'full', false, S).e; const r = B.PT.port([{ X, w: 1 }], B.C.mini, S, { t0: -1e9, lag }); const v = (r.val / r.dca - 1) * 100; mx = Math.max(mx, Math.abs(Math.log1p(e / 100) - Math.log1p(v / 100))); }
console.log('скальп: c12_px = c12_port, наиб. расхождение', mx);
