/* c12 круг 2: разведка «сухого пороха» и покупки обвала по закрытию (не от минимума дня). */
const B = require('./c12_lib.js'); B.tee('r2');
const { scr, F75p, C } = B;
const SB = (b) => ({ ...C.mini, base: b });
const crash = (k, f, o = {}) => ({ ...F75p, h1: { trade: (c) => { const { X, j } = c; if (j < 1 || X.ind.age[j] < 60) return 0; return X.c[j] <= (1 - k) * X.c[j - (o.d || 1)] ? f * Math.max(0, c.cash - c.st.owed) : 0; } } });
const V = [
  ['взнос без сигнала ×0,9', F75p, { S: SB(0.9) }],
  ['взнос без сигнала ×0,8', F75p, { S: SB(0.8) }],
  ['взнос без сигнала ×0,6', F75p, { S: SB(0.6) }],
  ['обвал закр. −15%/1д → 20%', crash(0.15, 0.2)],
  ['обвал закр. −10%/1д → 15%', crash(0.10, 0.15)],
  ['обвал закр. −25%/3д → 25%', crash(0.25, 0.25, { d: 3 })],
];
for (const [nm, p, o] of V) scr(nm, p, { w: 30, ...(o || {}) });
console.log('вариантов:', V.length);
