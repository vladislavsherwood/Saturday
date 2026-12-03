/* c12 диагностика: доля резерва в капитале монет пользователя под F75p (средняя, в конце), число исполнений лесенок. */
const B = require('./c12_lib.js'); B.tee('diag1');
for (const { X, w } of B.PF.USER) {
  const tr = [], log = [], pol = { ...B.F75p, trace: tr, wick: { ...B.F75p.wick, log }, wickX: B.F75p.wickX.map((x) => ({ ...x, log })) };
  B.P.edge(X, B.C.mini, 0, 'full', false, pol);
  const sh = tr.map(([i, c, u]) => c / (c + u * X.c[i])).filter(isFinite), m = sh.reduce((a, v) => a + v, 0) / sh.length;
  const last = tr[tr.length - 1]; const se = last[1] / (last[1] + last[2] * X.c[last[0]]);
  const yrs = X.n / 365;
  console.log(`${X.name.padEnd(9)} w${w} лет ${yrs.toFixed(1)} доля резерва ср ${(m * 100).toFixed(0)}% в конце ${(se * 100).toFixed(0)}% исполнений лесенок ${log.length} (−25: ${log.filter((r) => r[2] === 0.25).length}, −40: ${log.filter((r) => r[2] === 0.4).length}, −60: ${log.filter((r) => r[2] === 0.6).length})`);
}
