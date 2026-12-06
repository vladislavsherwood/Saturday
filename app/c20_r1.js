/* c20 круг 1 (диагностика, 0 вариантов): ценность доллара, купленного в день с d BTC к средней в корзине, — лог(цена через h / цена дня) минус среднее по всем дням той же монеты.
   Только отбор (подбор) и сам BTC. Окна 20/50/100/200 нед. */
const B = require('./c20_lib.js'); B.tee('r1');
const { P, T } = B; const G = P.load();
const bins = [[-9, -0.4], [-0.4, -0.3], [-0.3, -0.2], [-0.2, -0.1], [-0.1, 0], [0, 0.2], [0.2, 9]];
const lbl = bins.map(([a, b]) => `${a < -1 ? '<' : ''}${(100 * (a < -1 ? b : a)).toFixed(0)}${a < -1 ? '' : '…' + (b > 1 ? '' : (100 * b).toFixed(0))}%`);
for (const w of [140, 350, 700, 1400]) for (const set of ['sel', 'BTC']) {
  const XS = set === 'BTC' ? [B.C.BY.BTC] : G.sel;
  const out = {}; for (const h of [90, 365, 'end']) { const A = bins.map(() => ({ s: 0, n: 0 }));
    for (const X of XS) { const d = B.dser(X, { w }); const n = X.n; let s0 = 0, n0 = 0; const v = [];
      for (let i = 0; i < n; i++) { if (X.ind.t[i] < T('2018-01-01')) continue; const k = h === 'end' ? n - 1 : i + h; if (k >= n) break; const l = Math.log(X.c[k] / X.c[i]); s0 += l; n0++; v.push([i, l]); }
      const m = s0 / n0; for (const [i, l] of v) { const dd = d[i]; if (!isFinite(dd)) continue; const b = bins.findIndex(([a, bb]) => dd >= a && dd < bb); A[b].s += l - m; A[b].n++; } }
    out[h] = A; }
  console.log(`${set} SMA ${w / 7} нед.: ` + bins.map((_, k) => `${lbl[k]}: ${['90', '365', 'end'].map((h) => out[h][k].n ? B.sg(out[h][k].s / out[h][k].n) : '—').join('/')} (${out[90][k].n})`).join(' | '));
}
console.log('(лог прибыли доллара к среднему дню монеты: через 90 дн / 365 дн / до конца ряда; в скобках — дней×монет)');
