/* c23 круг 8: паника «ступенями»: без запаха дна купить долю m, остаток — долг паники: выдать, когда монета ниже цены первого дня на x, или запах появился (счёт ≥ hi), или рынок ушёл вверх на u, или прошло N дней.
   Поля движка те же (pol.buy / pol.release: долг st.owed); ref — закрытие дня начала эпизода паники. */
const B = require('./c22_lib.js'); const I = require('./c23_ind.js'); const { F75p } = B; const fs = require('fs');
const L = '/tmp/claude-0/s/340590105700/scratchpad/c23/r8.txt'; fs.writeFileSync(L, ''); const lg = console.log; console.log = (...a) => { lg(...a); fs.appendFileSync(L, a.join(' ') + '\n'); };
const S = (X, j) => I.get(X, 'S')[j], D = (X, j) => I.get(X, 'dd')[j]; let n = 0;
function pol({ m, lo = 0.45, dd = 20, x = 0.15, hi = 0.55, u = 9, N = 999 }) {
  const b0 = F75p.buy, r0 = F75p.release;
  return { ...F75p, buy: (c) => { const s = b0(c); return !(S(c.X, c.j) < lo && D(c.X, c.j) >= dd) ? s : s * m; },
    release: (c) => { const k = r0(c) || 0, X = c.X, j = c.j, e = c.st.ep; if (e < 0) return k; const r = X.c[j] / X.c[e]; return r <= 1 - x || r >= 1 + u || S(X, j) >= hi || j - e >= N ? 1 : k; } }; }
const T = [['0,5; −15%', { m: 0.5 }], ['0,5; −25%', { m: 0.5, x: 0.25 }], ['0,25; −15%', { m: 0.25 }], ['0,5; −10%', { m: 0.5, x: 0.1 }], ['0,5; −15% или +10%', { m: 0.5, u: 0.1 }], ['0,5; −15% или 7 дн', { m: 0.5, N: 7 }], ['0,5; −15% или 20 дн', { m: 0.5, N: 20 }], ['0,25; −10% или +5% или 14 дн', { m: 0.25, x: 0.1, u: 0.05, N: 14 }],
  ['0; −10% или 5 дн (только подождать)', { m: 0, x: 0.1, N: 5 }], ['0,5; −15%, только BTC −45%', { m: 0.5, dd: 45 }], ['0,5; −15%, всегда (счёт не важен)', { m: 0.5, lo: 9, dd: -1 }]];
for (const [nm, o] of T) { B.scr(`ступени: ${nm}`, pol(o), { w: 48 }); n++; }
console.log('вариантов', n);
