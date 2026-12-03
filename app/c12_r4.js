/* c12 круг 4: разведка «фитиль-скальп» — лимитка ниже вчерашнего закрытия, купленное продаётся по закрытию того же дня (позиция не меняется, меняется только резерв).
   Варианты: всегда продавать по закрытию / продавать, только если закрытие выше лимита (иначе держать, как лесенка). Размер — доля резерва без долга паники. */
const B = require('./c12_lib.js'); B.tee('r4');
const { scr, F75p } = B; const FEE = 0.001;
// lv: [[k, f]] — уровни (k — глубина от закрытия дня j, f — доля резерва без долга); mode: 'all' | 'win' (держать, если закрытие ≤ лимита)
const scalp = (lv, mode = 'all', base = F75p) => ({ ...base, h1: {
  trade: (c) => { const { X, i, j, s } = c; s.pnl = 0; if (j < 0 || X.ind.age[j] < 60) return 0; const ref = X.c[j]; let av = Math.max(0, c.cash - c.st.owed), buyU = 0, buyAmt = 0;
    for (const [k, f] of lv) { const lim = ref * (1 - k); if (!(X.l[i] <= lim)) continue; const amt = f * av; if (!(amt > 0)) continue;
      if (mode === 'all' || X.c[i] > lim) s.pnl += amt * ((1 - FEE) * (1 - FEE) * X.c[i] / lim - 1); else { buyAmt += amt; buyU += amt / lim; } }
    return buyAmt > 0 ? [buyAmt, buyAmt / buyU] : 0; },
  end: (c) => -(c.s.pnl || 0) } });
const V = [
  ['скальп −25/−40/−60 → 15/25/35%', scalp([[0.25, 0.15], [0.4, 0.25], [0.6, 0.35]])],
  ['скальп −25/−40/−60 ×2', scalp([[0.25, 0.3], [0.4, 0.5], [0.6, 0.7]])],
  ['скальп −15/−25/−40 → 15/25/35%', scalp([[0.15, 0.15], [0.25, 0.25], [0.4, 0.35]])],
  ['скальп −20 → 50%', scalp([[0.2, 0.5]])],
  ['скальп-выигрыш −25/−40/−60 ×2', scalp([[0.25, 0.3], [0.4, 0.5], [0.6, 0.7]], 'win')],
];
for (const [nm, p] of V) scr(nm, p, { w: 32 });
console.log('вариантов:', V.length);
