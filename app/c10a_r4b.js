/* c10a круг 4б: проверка прокси IV до DVOL — регрессия по RV7/30/90/365 (обучена на DVOL BTC+ETH 2021+) с «якорем» на выборках сделок Deribit против прежнего k × RV30.
   Проверка вне обучения: (1) сделки BTC 2017–2020, ETH 2019–2020, SOL 2022–2026 (ATM сделок против прокси без якоря), (2) смещение при высоком перцентиле. */
const A = require('./c10a_lib.js'); A.tee('r4b'); require('./c10a_cal_apply.js')(A);
console.log('коэффициенты (1, lnRV7, lnRV30, lnRV90, lnRV365):', A.getBeta().map((x) => x.toFixed(3)).join(' '));
for (const X of A.XS) {
  const smp = Object.entries(A.OPT.atm[X.name]).map(([d, a]) => [A.T(d), a]); const ti = new Map(Array.from(X.ind.t, (t, i) => [t, i]));
  const R = {}; for (const [t, a] of smp) { const i = ti.get(t); if (i == null || i < 400) continue; const y = A.day(t).slice(0, 4), px = A.proxyAt(X, i), kx = A.IVP.k[X.name] * X.ind.c10_rv30[i];
    const pr = X.ind.c10_rv30[i]; (R[y] = R[y] || []).push([a / px, a / kx]); }
  for (const [y, v] of Object.entries(R)) { const med = (q) => { const s = v.map((x) => x[q]).sort((a, b) => a - b); return s[Math.floor(s.length / 2)].toFixed(3); }; console.log(X.name, y, 'n', v.length, 'сделки/регрессия', med(0), 'сделки/kRV30', med(1)); }
}
// смещение при высокой IV: настоящая ATM (DVOL) / прокси-регрессия, по перцентилю прокси (только BTC/ETH 2021+, это обучающая выборка — контроль формы)
for (const X of A.XS.slice(0, 2)) { const dv = X.name === 'BTC' ? X.ind.op_dv : X.ind.op_dve, rA = X.name === 'ETH' ? A.IVP.rAE : A.IVP.rA; const px = Float64Array.from(X.ind.t, (_, i) => (i >= 400 ? A.proxyAt(X, i) : NaN));
  const B = {}; for (let i = 765; i < X.n; i++) if (isFinite(dv[i])) { let b = 0, m = 0; for (let q = i - 364; q <= i; q++) { m++; if (px[q] <= px[i]) b++; } const pp = b / m, k = pp > 0.9 ? '>0.9' : pp > 0.8 ? '0.8–0.9' : pp > 0.5 ? '0.5–0.8' : '<0.5'; (B[k] = B[k] || []).push((rA * dv[i]) / 100 / px[i]); }
  console.log(X.name, Object.entries(B).map(([k, v]) => { v.sort((a, b) => a - b); return `${k}: ${v[Math.floor(v.length / 2)].toFixed(3)} (n ${v.length})`; }).join(' | ')); }
