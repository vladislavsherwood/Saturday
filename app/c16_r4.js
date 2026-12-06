/* c16 круг 4: точка C (покупка при разрыве > 2% счёта, продажа при разрыве > 1% счёта и > 65% позиции, лимит 10) — стартовая доля f и устойчивость. */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r4');
const { trackCfg, pct, ONEPLUS, STARTS } = L; const STK = F.STK; let nv = 0;
const LUMP = F.evalF((s) => F.fx(F.lumpCfg(), s, { stk: STK }));
const C = { th: 0, thw: 0.02, sell: 0.01, sellRel: 0.65, tax: 0 };
const run = (nm, f, sel) => { nv++; const E = F.evalF(f, sel); F.lineF(nm, E, sel ? null : LUMP, { w: 50 }); return E; };
console.log('=== стартовая доля f (остальное — резерв) ===');
for (const f of [0, 0.25, 0.5, 0.75, 1]) run(`C, f ${f * 100}%`, (s) => F.fx(trackCfg(10, F.fixShadow(s, { f, r: 1 - f, stk: STK, key: 'r4' }), C), s, { stk: STK }));
for (const f of [1, 0.5]) {
  console.log(`\n=== устойчивость, f ${f * 100}% ===`);
  const sh = (o = {}) => (s) => F.fixShadow(s, { f, r: 1 - f, stk: STK, key: 'r4', ...o });
  run('лимит 15 (11–15-я по 0,3%, мин $24 ≈ 0,6% от 4000$)', (s) => F.fx(trackCfg(15, sh()(s), C), s, { stk: STK, fee: (a, n) => (n <= 10 ? 0 : Math.max(24 / 4000, 0.003 * a)) }));
  run('без лимита', (s) => F.fx(trackCfg(999, sh()(s), C), s, { stk: STK }));
  run('исполнение на день позже', (s) => F.fx(trackCfg(10, sh()(s), { ...C, dayLag: 1 }), s, { stk: STK }));
  run('кэш 4% годовых (и в тени)', (s) => F.fx(trackCfg(10, sh({ y: 0.04 })(s), C), s, { stk: STK, y: 0.04 }));
  run('без стейкинга (обычные ETF)', (s) => F.fx(trackCfg(10, sh({ stk: [0, 0, 0] })(s), C), s, {}));
  run('TER 0,75%', (s) => F.fx(trackCfg(10, sh()(s), C), s, { stk: STK, ter: 0.0075 }));
  run('веса BTC/ETH/SOL 2/3/3', (s) => F.fx(trackCfg(10, sh({ w: [2, 3, 3] })(s), C), s, { stk: STK }));
  run('старты 15-го числа (без сравнения с базой)', (s) => F.fx(trackCfg(10, sh()(s), C), s, { stk: STK }), STARTS.map((t) => t + 14));
}
console.log('вариантов', nv);
