/* c22 круг 5: размер от прошлой точности семьи на этой монете (онлайн, только созревшие сигналы: исход через H дней ≤ j).
   Продажа удачна, если через H дней цена ниже цены сигнала; покупка — если выше. Доля удачных из последних N ≥ minN: ≥ hi → × up, ≤ lo → × dn. Только подбор. */
const B = require('./c22_lib.js'); if (require.main === module) B.tee('r5');
const { F75p } = B; const A0 = F75p.c7_act;
const buyM = (a, m) => 1 + (a - 1) * m, sellM = (a, m) => Math.max(-1, a * m);
function mk({ H = 30, N = 6, minN = 3, hi = 0.67, lo = 0.34, up = 1.5, dn = 0.5, fams = null, side = 'both', nomeme = false }) {
  const W = new WeakMap();
  return { ...F75p, c7_act: (ctx) => {
    const a = A0(ctx), f = ctx.r.f, { X, j } = ctx; if (!f || (fams && !fams.includes(f))) return a; if (nomeme && X.ind.meme[j] > 0.5) return a;
    const isS = a < 0, isB = a > 1; if (!isS && !isB) return a; if ((side === 's' && !isB) === false && side === 's' && isB) return a; if (side === 'b' && isS) return a; if (side === 's' && isB) return a;
    let m = W.get(X); if (!m) W.set(X, (m = {})); const k = f + (isS ? 's' : 'b'); const L = m[k] || (m[k] = new Set()); L.add(j);
    const ks = [...L].filter((x) => x + H <= j).sort((x, y) => x - y); // созревшие
    // прореживание: один сигнал на эпизод (≥ 7 дн между)
    const ep = []; for (const x of ks) if (!ep.length || x - ep[ep.length - 1] >= 7) ep.push(x);
    const last = ep.slice(-N); if (last.length < minN) return a;
    const c = X.c; const ok = last.filter((x) => (isS ? c[x + H] < c[x] : c[x + H] > c[x])).length / last.length;
    const mult = ok >= hi ? up : ok <= lo ? dn : 1; if (mult === 1) return a;
    return isS ? sellM(a, mult) : buyM(a, mult);
  } };
}
if (require.main === module) {
let n = 0;
const grid = [
  {}, { H: 14 }, { H: 60 }, { N: 4, minN: 3 }, { N: 10, minN: 4 },
  { up: 1, dn: 0.5 }, { up: 1.5, dn: 1 }, { up: 1.25, dn: 0.75 }, { side: 's' }, { side: 'b' },
  { fams: ['fear'] }, { fams: ['buy'] }, { hi: 0.75, lo: 0.25 },
];
for (const g of grid) { B.tuneOnly('точность ' + JSON.stringify(g), mk(g)); n++; }
console.log('вариантов', n);
}
module.exports = { mk };
