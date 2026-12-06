/* c21: разовая сумма в ETF — лимитная лесенка 120 дней, потом что делать с остатком.
   Вариант владельца: после срока остаток становится резервом ETF-версии combo8 (правило C, c16) — покупать только в дни, когда покупает стратегия.
   Сравнение: «всё сразу + правило C», «1/3 + правило C с первого дня», лесенка + по рынку / частями 3 мес / в резерв стратегии. Основа — c16_lib (fixShadow, fx, trackCfg). */
const fs = require('fs'), F = require('./c16_lib.js'), { L } = F;
const { trackCfg, XS, IDX, TD, TEND, T, STARTS, q, day, ADDY } = L, STK = F.STK;
const C = { th: 0, thw: 0.02, sell: 0.01, sellRel: 0.65, tax: 0 };
const fng = {}; for (const x of JSON.parse(fs.readFileSync('/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/fng/fng.json')).data) fng[Math.floor(x.timestamp / 86400)] = +x.value;
const low = (k, t) => { const i = IDX[k].get(t); return i == null ? NaN : XS[k].l[i]; };
// тень из трёх рукавов (у каждого своя стартовая доля f_k), рукав = 1/3 капитала (монеты, доступные в день t0 входа)
function shadow3(t0, fk) {
  const S = [0, 1, 2].map((k) => F.fixShadow(t0, { f: fk[k], r: 1 - fk[k], w: [0, 1, 2].map((j) => +(j === k)), stk: STK, key: 'c21' + k }));
  const n = S[0].W.length, V = [0, 1, 2].map(() => new Float64Array(n)), W = new Float64Array(n);
  for (let d = 0; d < n; d++) { for (let k = 0; k < 3; k++) { V[k][d] = S[k].V[k][d] / 3; W[d] += S[k].W[d] / 3; } }
  return { W, V };
}
const LV = { F: [[0.10, 2 / 9], [0.20, 2 / 9], [0.30, 2 / 9]], G2: [[0.15, 1 / 4], [0.30, 1 / 4], [0.45, 1 / 4]] }, FIRST = { F: 1 / 3, G2: 1 / 4 };
/* cfg: фаза 1 (до dl) — лесенка, фаза 2 — mode: 'mkt' (остаток по рынку, затем правило C с f=1), 'dca' (6 частей раз в 2 нед., затем правило C), 'res' (остаток — резерв тени), 'hold' */
function ladderCfg(t0, lad, dl, mode) {
  const lv = LV[lad], first = FIRST[lad]; let ref = null, done = new Set(), inner = null, innerD = 0, dcaN = 0, dcaLast = -99, sleeve = null;
  return { B: 10, decide(c) {
    if (!sleeve) { const ks = [0, 1, 2].filter((k) => c.av[k]); sleeve = [0, 1, 2].map((k) => (ks.includes(k) ? c.Wv / ks.length : 0)); }
    if (!ref) { ref = c.P.slice(); return [0, 1, 2].filter((k) => sleeve[k] > 0).map((k) => [k, sleeve[k] * first]); }
    if (c.d < dl) { const out = []; for (let k = 0; k < 3; k++) if (sleeve[k]) for (const [x, f] of lv) { const key = k + ':' + x, lvl = ref[k] * (1 - x); if (done.has(key)) continue;
        if (low(k, c.t) <= lvl) { done.add(key); out.push([k, sleeve[k] * f * (lvl > 0 ? c.P[k] / lvl : 1)]); } } // покупка по цене уровня: сумма × close/уровень → столько же монет, сколько по уровню
      return out; }
    if (mode === 'hold') return [];
    if (!inner) {
      const inv = [0, 1, 2].map((k) => (sleeve[k] ? Math.min(1, c.u[k] * c.P[k] / (c.Wv / 3)) : 0));
      if (mode === 'mkt') { inner = 'mkt'; const need = [0, 1, 2].map((k) => Math.max(0, c.Wv / 3 - c.u[k] * c.P[k])), s = need.reduce((a, b) => a + b, 0); innerD = c.d + 1;
        inner = { sh: null, at: c.d + 1 }; return [0, 1, 2].filter((k) => need[k] > 0).map((k) => [k, need[k] * Math.min(1, c.cash / s)]); }
      if (mode === 'dca') { if (dcaN < 6) { if (c.d - dcaLast >= 14) { dcaLast = c.d; const left = 6 - dcaN++; return [0, 1, 2].filter((k) => sleeve[k]).map((k) => [k, c.cash / left / 3]); } return []; }
        inner = { sh: null, at: c.d }; }
      if (mode === 'res') inner = { sh: shadow3(c.t, inv), at: c.d, cfg: null };
    }
    if (!inner.sh) inner.sh = shadow3(c.t, [0, 1, 2].map((k) => (sleeve[k] ? Math.min(1, c.u[k] * c.P[k] / (c.Wv / 3)) : 0))), inner.at = c.d;
    if (!inner.cfg) inner.cfg = trackCfg(10, inner.sh, C);
    return inner.cfg.decide({ ...c, d: c.d - inner.at });
  } };
}
const runs = {
  'всё сразу + правило C': (s) => F.fx(trackCfg(10, F.fixShadow(s, { f: 1, r: 0, stk: STK, key: 'r5' }), C), s, { stk: STK }),
  '1/3 сразу, остаток — резерв правила C с 1-го дня': (s) => F.fx(trackCfg(10, F.fixShadow(s, { f: 1 / 3, r: 2 / 3, stk: STK, key: 'r5' }), C), s, { stk: STK }),
  'всё сразу и держать': (s) => F.fx(F.lumpCfg(), s, { stk: STK }),
};
for (const lad of ['F', 'G2']) for (const [m, nm] of [['mkt', 'по рынку'], ['dca', 'раз в 2 нед. 3 мес'], ['res', 'в резерв стратегии (идея)'], ['hold', 'держать, без стратегии']])
  runs[`${lad === 'F' ? '1/3 + −10/−20/−30' : '1/4 + −15/−30/−45'}, 120 дн → ${nm}`] = (s) => F.fx(ladderCfg(s, lad, 120, m), s, { stk: STK });
// выборки: эпизоды страха < 10 (старт — следующий день), шире (страх ≤ 15 и BTC −50% от макс., каждые 10 дн), все месяцы 2018–2025
const bt = XS[0].t, bc = XS[0].c; let mx = 0; const dd = {}; for (let i = 0; i < bt.length; i++) { mx = Math.max(mx, bc[i]); dd[bt[i]] = bc[i] / mx - 1; }
const ep = []; for (const t of Object.keys(fng).map(Number).sort((a, b) => a - b)) if (fng[t] < 10 && dd[t] != null && (!ep.length || t - ep[ep.length - 1].t > 30)) ep.push({ t }); else if (fng[t] < 10 && ep.length) ep[ep.length - 1].last = t;
const Hmax = (t) => ADDY(t, 1) <= TEND;
const E10 = ep.map((e) => e.t + 1).filter((t) => t >= T('2018-02-01') && Hmax(t));
const BR = bt.filter((t) => fng[t] <= 15 && dd[t] < -0.5 && t >= T('2018-02-01') && Hmax(t)).filter((t, i) => i % 10 === 0);
const ALL = STARTS.filter(Hmax);
const R = (r, te) => F.resF(r, te);
console.log('Старты страх<10:', E10.map((t) => day(t).slice(0, 7)).join(' '), '| шире:', BR.length, '| все месяцы:', ALL.length);
for (const [nm, S] of [['страх < 10', E10], ['шире: страх ≤ 15 и BTC −50%', BR], ['все месяцы 2018–2025', ALL]]) {
  console.log(`\n== ${nm}: ${S.length} стартов. Итог через 1 год и к 12.11.2026 (итог/старт), к «всё сразу + правило C» ==`);
  const base = {}; for (const s of S) { const r = runs['всё сразу + правило C'](s); base[s] = [R(r, ADDY(s, 1)).mult, R(r, TEND).mult]; }
  for (const [rn, f] of Object.entries(runs)) {
    const o = S.map((s) => { const r = f(s), a = R(r, ADDY(s, 1)), b = R(r, TEND); return { y1: a.mult, end: b.mult, mdd: a.mdd, r1: a.mult / base[s][0], rE: b.mult / base[s][1], tr: r.nTr / ((TEND - s) / 30.44), mm: r.maxM }; });
    const g = (k, p) => q(o.map((x) => x[k]), p);
    console.log(`${rn.padEnd(52)} | 1 год: мед ×${g('y1', .5).toFixed(2)} худш ×${Math.min(...o.map((x) => x.y1)).toFixed(2)} просадка мед ${(g('mdd', .5) * 100).toFixed(0)}% худш ${(Math.min(...o.map((x) => x.mdd)) * 100).toFixed(0)}% | к базе 1 г мед ${((g('r1', .5) - 1) * 100).toFixed(1)}% лучше ${o.filter((x) => x.r1 > 1.0001).length}/${o.length} | к концу ряда: мед ×${g('end', .5).toFixed(1)} к базе ${((g('rE', .5) - 1) * 100).toFixed(1)}% лучше ${o.filter((x) => x.rE > 1.0001).length}/${o.length} | сделок/мес ${g('tr', .5).toFixed(1)} макс ${Math.max(...o.map((x) => x.mm))}`);
  }
}
