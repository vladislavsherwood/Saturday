/* c22 круг 6: «продажа выше прошлой продажи» — продажа семьи × m, если цена сейчас выше цены прошлого эпизода продаж этой семьи на монете на x (прошлый эпизод ≥ G дн назад).
   Простая форма механизма круга 5 (серия ложных тревог = цена росла после продаж). Только подбор. */
const B = require('./c22_lib.js'); if (require.main === module) B.tee('r6');
const { F75p } = B; const A0 = F75p.c7_act;
const sellM = (a, m) => Math.max(-1, a * m);
function mk({ x = 0.2, m = 1.5, G = 14, fams = null, K = 1 }) {
  const W = new WeakMap();
  return { ...F75p, c7_act: (ctx) => {
    const a = A0(ctx), f = ctx.r.f, { X, j } = ctx; if (!f || !(a < 0) || (fams && !fams.includes(f))) return a;
    let s = W.get(X); if (!s) W.set(X, (s = {})); const L = s[f] || (s[f] = new Set()); L.add(j);
    const ks = [...L].filter((k) => k < j).sort((u, v) => u - v); const ep = []; for (const k of ks) if (!ep.length || k - ep[ep.length - 1] >= 7) ep.push(k); else ep[ep.length - 1] = ep[ep.length - 1];
    const prev = ep.filter((k) => j - k >= G).slice(-K); if (prev.length < K) return a;
    return prev.every((k) => X.c[j] > X.c[k] * (1 + x)) ? sellM(a, m) : a;
  } };
}
if (require.main === module) { let n = 0;
  for (const g of [{}, { x: 0 }, { x: 0.5 }, { x: 1 }, { m: 2 }, { K: 2 }, { K: 3 }, { G: 30 }, { fams: ['fear'] }, { x: 0.5, K: 2 }]) { B.tuneOnly('6 ' + JSON.stringify(g), mk(g)); n++; }
  console.log('вариантов', n); }
module.exports = { mk };
