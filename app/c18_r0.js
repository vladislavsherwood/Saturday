/* c18, круг 0: стенд. (1) отклик депозита отдельным счётом против точной разницы «с депозитом − без» (полный прогон монеты со взносом); (2) безусловный взнос по корзинам и режимам.
   node app/c18_r0.js; лог scratchpad/c18/r0.txt */
const L = require('./c18_lib.js'); L.tee('r0');
const { C, PT, S, POL, T, day, pct } = L;
// (1) линейность
let mx = 0, mxR = 0, nn = 0; const rows = [];
for (const nm of ['BTC', 'ETH', 'SOL', 'DOGE', 'XRP']) { const X = C.BY[nm]; if (!X) continue;
  for (let t = T('2018-06-01'); t <= T('2024-06-01'); t += 97) { const i = t - X.t[0]; if (i < 60 || i + 730 >= X.n) continue;
    const b = PT.mk(X, S, 0, 0, POL); for (let k = 0; k <= i + 730; k++) b.step(10); const vb = b.val;
    for (const mode of ['res', 'buy']) for (const D of [900, null]) {
      // D null — депозит = стоимость базы в день t (удвоение счёта)
      let Dv = D; if (Dv == null) { const bb = PT.mk(X, S, 0, 0, POL); for (let k = 0; k < i; k++) bb.step(10); Dv = Math.max(900, bb.val); }
      const pol = { ...POL, dep: { mode, amt: (c) => (c.i === i ? Dv : 0) } }; const m = PT.mk(X, S, 0, 0, pol); for (let k = 0; k <= i + 730; k++) m.step(10);
      const ex = (m.val - vb) / Dv, r = L.resp(X, i, mode).hv[1], d = Math.abs(Math.log(ex / r)); nn++; if (D) mx = Math.max(mx, d); else mxR = Math.max(mxR, d);
      if (d > 0.02) rows.push(`${nm} ${day(t)} ${mode} D=${Dv.toFixed(0)} точно ×${ex.toFixed(3)} отклик ×${r.toFixed(3)}`);
    } } }
console.log(`(1) отклик отдельным счётом против точной разницы, 2 года: ${nn} сравнений; макс. |лог| при D = 90 дн взноса ${mx.toFixed(4)}, при D = стоимости счёта ${mxR.toFixed(4)}`);
for (const r of rows.slice(0, 12)) console.log('   ' + r);
// (2) безусловный взнос
const cut = T('2021-07-01');
for (const [nm, coins] of Object.entries(L.SETS)) for (const mode of ['res', 'buy', 'fast', 'uni182', 'uni365']) {
  const u = /^uni/.test(mode) ? +mode.slice(3) : 0;
  const E = L.events(coins, () => true, { mode });
  const a = E.filter((e) => e.t < cut), b = E.filter((e) => e.t >= cut);
  console.log(`${nm.padEnd(5)} ${mode.padEnd(6)} | до 07.2021 2г: ${L.line(L.summ(a, 1, u))}`);
  console.log(`${''.padEnd(12)} | с 07.2021 2г: ${L.line(L.summ(b, 1, u))}`);
  console.log(`${''.padEnd(12)} | все: 1г ${pct(L.summ(E, 0, u).med)} 2г ${pct(L.summ(E, 1, u).med)} 3г ${pct(L.summ(E, 2, u).med)} конец ${pct(L.summ(E, 'end', u).med)} (p10 1г ${pct(L.summ(E, 0, u).p10)} 2г ${pct(L.summ(E, 1, u).p10)})`);
  if (mode === 'res' || mode === 'buy') console.log(`${''.padEnd(12)} | ${L.risk(E).txt}`);
}
console.log('вариантов: 0 (стенд)');
