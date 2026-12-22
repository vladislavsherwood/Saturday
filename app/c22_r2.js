/* c22 круг 2: режимы рынка (бык/медведь/боковик по BTC к SMA200 и наклону), фаза халвинг-цикла, BTC → альты с лагом — множители семей combo8 (c7_act поверх POLU); только подбор. */
const B = require('./c22_lib.js'); B.tee('r2');
const I = require('./c22_ind.js');
const { F75p } = B; const A0 = F75p.c7_act;
const buyM = (a, m) => 1 + (a - 1) * m, sellM = (a, m) => Math.max(-1, a * m);
// g(ctx, a, fam) → новый a
const V = (g) => ({ ...F75p, c7_act: (ctx) => { const a = A0(ctx); return g(ctx, a, ctx.r.f); } });
const SELLF = new Set(['fear']), TOPF = new Set(['qt', 'top', 'pump', 'alt', 'euph']), BUYF = new Set(['buy']);
const reg = (ctx) => I.get(ctx.X, 'reg')[ctx.j];
const ph = (ctx) => I.get(ctx.X, 'halv')[ctx.j];
const vs = {
  'бык: страх ×0,5': (c, a, f) => (SELLF.has(f) && reg(c) === 1 ? sellM(a, 0.5) : a),
  'медведь: страх ×1,5': (c, a, f) => (SELLF.has(f) && reg(c) === -1 ? sellM(a, 1.5) : a),
  'боковик: страх ×0,5': (c, a, f) => (SELLF.has(f) && reg(c) === 0 ? sellM(a, 0.5) : a),
  'бык ×0,5 + медведь ×1,5 (страх)': (c, a, f) => (SELLF.has(f) ? (reg(c) === 1 ? sellM(a, 0.5) : reg(c) === -1 ? sellM(a, 1.5) : a) : a),
  'бык: вершины ×1,5': (c, a, f) => (TOPF.has(f) && reg(c) === 1 ? sellM(a, 1.5) : a),
  'медведь: паника ×0,5': (c, a, f) => (BUYF.has(f) && a > 1 && reg(c) === -1 ? buyM(a, 0.5) : a),
  'медведь: паника ×1,5': (c, a, f) => (BUYF.has(f) && a > 1 && reg(c) === -1 ? buyM(a, 1.5) : a),
  'бык: паника ×1,5': (c, a, f) => (BUYF.has(f) && a > 1 && reg(c) === 1 ? buyM(a, 1.5) : a),
  'боковик: паника ×1,5': (c, a, f) => (BUYF.has(f) && a > 1 && reg(c) === 0 ? buyM(a, 1.5) : a),
  'халвинг 365–640: продажи ×1,5': (c, a, f) => ((SELLF.has(f) || TOPF.has(f)) && ph(c) >= 365 && ph(c) < 640 ? sellM(a, 1.5) : a),
  'халвинг 640–1100: покупки ×0,5': (c, a, f) => (BUYF.has(f) && a > 1 && ph(c) >= 640 && ph(c) < 1100 ? buyM(a, 0.5) : a),
  'халвинг 640–1100: покупки ×1,5': (c, a, f) => (BUYF.has(f) && a > 1 && ph(c) >= 640 && ph(c) < 1100 ? buyM(a, 1.5) : a),
  'халвинг 1100+: покупки ×1,5': (c, a, f) => (BUYF.has(f) && a > 1 && ph(c) >= 1100 ? buyM(a, 1.5) : a),
  'халвинг 0–365: страх ×0,5': (c, a, f) => (SELLF.has(f) && ph(c) < 365 ? sellM(a, 0.5) : a),
  'лаг: альт не упал за BTC (7 дн) — страх ×1,5': (c, a, f) => { if (!SELLF.has(f) || c.X.name === 'BTC') return a; const b = I.get(c.X, 'b7')[c.j], x = I.get(c.X, 'c7')[c.j]; return b < -0.08 && x > b + 0.05 ? sellM(a, 1.5) : a; },
  'лаг: альт упал сильнее BTC (7 дн) — страх ×0,5': (c, a, f) => { if (!SELLF.has(f) || c.X.name === 'BTC') return a; const b = I.get(c.X, 'b7')[c.j], x = I.get(c.X, 'c7')[c.j]; return b < -0.05 && x < b - 0.1 ? sellM(a, 0.5) : a; },
  'лаг: паника, альт упал сильнее BTC — ×1,5': (c, a, f) => { if (!BUYF.has(f) || !(a > 1) || c.X.name === 'BTC') return a; const b = I.get(c.X, 'b7')[c.j], x = I.get(c.X, 'c7')[c.j]; return x < b - 0.1 ? buyM(a, 1.5) : a; },
};
let n = 0; for (const [nm, g] of Object.entries(vs)) { B.tuneOnly(nm, V(g), { w: 48 }); n++; }
console.log('вариантов', n);
