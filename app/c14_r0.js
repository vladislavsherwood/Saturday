/* c14, круг 0: стенд. Проверки: c14_px без новых полей = c11_px (все группы, сдвиги 0/1, F75p и combo8); c14_port = c11_port; однородность стратегии по деньгам (UNIT ×2 → итог ×2);
   lev с k = 1 и dep с нулём = основа. Основа: F75p (мир 0) и мир 1 (scheme6 на стенде JS) к F75p. Лог — scratchpad/c14/r0.txt */
const fs = require('fs'), Mod = require('module');
const Q = require('./c14_lib.js'); Q.tee('r0');
const { C, P, PF, F75p, POLU, sg } = Q;
const pth = require.resolve('./c11_px.js'); const m = new Mod(pth, module); m.filename = pth; m.paths = Mod._nodeModulePaths(__dirname); m._compile(fs.readFileSync(pth, 'utf8'), pth); const P11 = m.exports;
const G = P.load(); let mx = 0, n = 0;
for (const pol of [F75p, POLU]) for (const g of ['sel', 'ex', 'rnd', 'n100']) for (const X of G[g]) for (const lag of [0, 1]) for (const part of ['full', 'h1', 'h2']) {
  const a = P11.edge(X, C.mini, lag, part, false, pol).e, b = P.edge(X, C.mini, lag, part, false, pol).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); n++; }
console.log(`c14_px без новых полей к c11_px: макс. |Δ лога| ${mx.toExponential(2)} на ${n} прогонах`);
// k = 1 и депозит 0
let mx2 = 0; const polK1 = { ...F75p, lev: { k: () => 1, kw: () => 1, kwx: () => 1 } }, polD0 = { ...F75p, dep: { amt: () => 0 } };
for (const g of ['sel', 'ex']) for (const X of G[g]) for (const pol of [polK1, polD0]) { const a = P.edge(X, C.mini, 0, 'full', false, F75p).e, b = P.edge(X, C.mini, 0, 'full', false, pol).e; mx2 = Math.max(mx2, Math.abs(a - b)); }
console.log(`lev k=1 и dep 0 к основе: макс. |Δe| ${mx2.toExponential(2)}`);
// портфель: c14_port = c11_port
const P11p = require('./c11_port.js'), PT = Q.PT; let mx3 = 0, mx4 = 0;
for (const t0 of PF.SF.filter((_, k) => k % 10 === 0)) for (const lag of [0, 1]) {
  const a = P11p.port(PF.USER, C.mini, F75p, { t0, lag }), b = PT.port(PF.USER, C.mini, F75p, { t0, lag }), b2 = PT.port(PF.USER, C.mini, F75p, { t0, lag, UNIT: 20 });
  mx3 = Math.max(mx3, Math.abs(Math.log(a.val / a.inv) - Math.log(b.val / b.inv))); mx4 = Math.max(mx4, Math.abs(Math.log(b2.val / b.val) - Math.log(2))); }
console.log(`c14_port к c11_port: макс. |Δ лога| ${mx3.toExponential(2)}; однородность (взнос ×2 → итог ×2): макс. |Δ| ${mx4.toExponential(2)}`);
// однородность мира 1 (с займом)
let mx5 = 0; for (const t0 of PF.SF.filter((_, k) => k % 20 === 0)) { const b = PT.port(PF.USER, C.mini, Q.W1, { t0 }), b2 = PT.port(PF.USER, C.mini, Q.W1, { t0, UNIT: 20 }); mx5 = Math.max(mx5, Math.abs(Math.log(b2.val / b.val) - Math.log(2))); }
console.log(`однородность мира 1: ${mx5.toExponential(2)}`);
// основа
const t = Date.now();
const r0 = Q.scr('F75p к себе', F75p); console.log(`  [${Date.now() - t} мс]`);
Q.scr('мир 1 (scheme6 на JS) к F75p', Q.W1);
console.log('мир 1, займы:', Q.levStats(Q.W1).txt);
console.log('мир 1 ставка 15%:'); Q.scr('мир 1, 15%', Q.w1(F75p, { lev: { rate: 0.15 } }));
console.log('мир 1 без плеча (только доли scheme6):'); Q.scr('доли scheme6 без плеча', { ...Q.W1, lev: undefined });
