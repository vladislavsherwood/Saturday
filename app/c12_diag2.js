/* c12 диагностика: когда монеты пользователя ушли в резерв (последний год), цена продаж к цене конца. */
const B = require('./c12_lib.js'); B.tee('diag2');
const d = (X, i) => new Date(X.t[i] * 864e5).toISOString().slice(0, 10);
for (const { X } of B.PF.USER) {
  const tr = []; B.P.edge(X, B.C.mini, 0, 'full', false, { ...B.F75p, trace: tr });
  const n = tr.length; let s = '';
  for (const back of [720, 540, 365, 270, 180, 120, 90, 60, 30, 0]) { const k = n - 1 - back; if (k < 0) continue; const [i, c, u] = tr[k]; s += ` ${d(X, i).slice(2, 7)}:${Math.round((100 * c) / (c + u * X.c[i]))}%@${(X.c[i] / X.c[n - 1]).toFixed(2)}`; }
  console.log(X.name.padEnd(9), s);
}
