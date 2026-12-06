/* c16 круг 0: базы фиксированной суммы (ETF, стейкинг ETH/SOL, TER 0,25%, дни торгов США), эталон «combo8 со взносами» (IRR, TWR, итог/вложено) и первый взгляд на три семьи. */
const F = require('./c16_lib.js'); const { L } = F; F.tee('r0');
const { T, TEND, STARTS, q, pct, POL, shadow, etf, evalRun, trackCfg, res } = L;
const STK = F.STK; let nv = 0;
const run = (nm, f, Rb) => { nv++; const E = F.evalF(f); F.lineF(nm, E, Rb); return E; };
console.log('=== базы: 15 000 ₪ (CAP = 1) одной суммой, ETF + стейкинг ETH 2,5% / SOL 6%, TER 0,25%, кэш 0% ===');
const LUMP = run('купить всё в день старта (поровну) и держать', (s) => F.fx(F.lumpCfg(), s, { stk: STK }));
for (const N of [6, 12, 24]) run(`равно за ${N} мес (1-й торг. день месяца)`, (s) => F.fx(F.dcaNCfg(N), s, { stk: STK }), LUMP);
run('всё в BTC в день старта', (s) => F.fx(F.lumpCfg(0), s, { stk: STK }), LUMP);
run('купить всё и держать, без стейкинга', (s) => F.fx(F.lumpCfg(), s, {}), LUMP);

console.log('\n=== эталон: combo8 со взносами $1000/мес (96 стартов, итог 12.11.2026) — IRR, TWR (индекс без взносов), итог/вложено ===');
function twr(r, dEnd) { let nav = 1; for (let d = 1; d <= dEnd; d++) { const p = r.W[d - 1]; if (p > 0) nav *= (r.W[d] - r.DEP[d]) / p; } return nav; }
function refRow(nm, f) {
  nv++; const ir = [], tw = [], mu = [], twT = [], irT = [], twH = [];
  for (const t0 of STARTS) { const r = f(t0), e = res(r, TEND); ir.push(e.irr); mu.push(e.val / e.inv); const yrs = (TEND - t0) / 365.25, n = twr(r, TEND - t0); tw.push(Math.pow(n, 1 / yrs) - 1);
    if (t0 >= T('2022-01-01')) { twT.push(n); irT.push(e.irr); } if (t0 <= T('2021-12-01')) twH.push(twr(r, L.H1END - t0)); }
  console.log(`${nm.padEnd(44)} | IRR мед ${pct(q(ir, 0.5), 1)}% p10 ${pct(q(ir, 0.1), 1)}% | TWR-CAGR мед ${pct(q(tw, 0.5), 1)}% p10 ${pct(q(tw, 0.1), 1)}% | итог/вложено мед ${q(mu, 0.5).toFixed(2)} p10 ${q(mu, 0.1).toFixed(2)} | TWR-индекс подбор (31.12.22) мед ${q(twH, 0.5).toFixed(2)} p10 ${q(twH, 0.1).toFixed(2)} | проверка мед ${q(twT, 0.5).toFixed(2)} p10 ${q(twT, 0.1).toFixed(2)}`);
}
const shS = (s) => shadow(POL.full, s, { stk: STK, key: 'full' }), sh0 = (s) => shadow(POL.full, s, { key: 'full' });
refRow('combo8 со взносами (крипта, без стейкинга)', sh0);
refRow('combo8 со взносами, монеты стейкаются', shS);
refRow('ETF B-10 + стейкинг (c15, главная)', (s) => etf(trackCfg(10, shS(s), { th: 0.25, sell: 0.01, sellRel: 0.65, tax: 0 }), s, { stk: STK }));

console.log('\n=== первый взгляд на семьи (крипто-счёт = тень, без лимита, комиссия 0,1%, календарные дни, без стейкинга) ===');
const CR = run('крипта: купить всё и держать', (s) => F.fx(F.lumpCfg(), s, { ter: 0, tdOnly: false, fee: (a) => 0.001 * a }));
for (const [f, N] of [[0, 180], [0, 365], [0, 730], [0.5, 365], [1, 365], [0, 1e9]]) run(`(а/б) фикс. combo8: старт ${f * 100}% в рынок, взнос из кэша ${N > 1e8 ? '—' : N + ' дн'}`, (s) => F.asAcc(F.fixShadow(s, { f, N, key: 'r0' })), CR);
const EX = (sh) => trackCfg(999, sh, { th: 0, thw: 0, sell: 0, sellRel: 0, tax: 0 });
for (const [warm, mode] of [[0, 'sleeve'], [0, 'port'], [Infinity, 'sleeve'], [Infinity, 'port']]) run(`(в) тень со взносами ${warm ? 'зрелая' : 'с t0'}, ${mode}, слежение точно`, (s) => F.fx(EX(F.dcaTarget(s, { warm, mode })), s, { ter: 0, tdOnly: false, fee: (a) => 0.001 * a }), CR);
console.log('вариантов', nv);
