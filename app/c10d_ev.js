/* c10d круг 3: событийный разбор признаков «смерти» монеты на честной вселенной (все монеты, бывшие в первых 150 местах CMC; включая умершие).
   Наблюдения — 1-е число каждого месяца 2018-01 … 2024-11 (горизонт 2 года), монета была в первых 100 (без стейблов) хотя бы раз за 3 года до даты, возраст ≥ 365 дн, не BTC.
   Исход: fw — лог цены к BTC через 730 дн (ряд кончился — последняя цена, «исчезла»), mx — максимум цены к BTC за 730 дн к текущей.
   «Смерть» — fw < ln 0,25 или исчезла; «ложный выход» — через 2 года к BTC ≥ ×2 (fw > ln 2) или в пути ≥ ×3 (mx ≥ 3).
   Первое срабатывание правила по монете (событие) — отдельно: то же, но одна точка на монету (первая дата срабатывания). Запуск: node app/c10d_ev.js */
const Z = require('./c10d_lib.js'); const { T, D, coin, S, SD, ST, STAB, RK, snapIdx } = Z; const PF = require('./c10d_pf.js'); const { rkBest, rkAgo } = PF;
Z.tee('ev');
const ids = require('fs').readdirSync(__dirname + '/cache/c10d_d').map((f) => +f.replace('.json', ''));
const top100ever = (id, t) => { const rk = RK[id]; if (!rk) return false; const s = snapIdx(t); for (let k = Math.max(0, s - 156); k <= s; k++) if (rk[k] <= 130) return true; return false; }; // ≈ первые 100 без стейблов
const H = 730; const obs = [];
for (const id of ids) { if (STAB[id]) continue; const X = coin(id); if (!X || X.name === 'BTC') continue; const b = X.ind.btcp;
  for (let y = 2018; y <= 2024; y++) for (let m = 1; m <= 12; m++) { const t = T(`${y}-${String(m).padStart(2, '0')}-01`); if (t > T('2024-11-12')) continue; const i = t - X.t[0]; if (i < 365 || i >= X.n) continue;
    if (!top100ever(id, t)) continue;
    const r0 = X.c[i] / b[i]; const j = Math.min(X.n - 1, i + H); const gone = X.t[X.n - 1] < Math.min(Z.TEND - 30, t + H); let mx = 0; for (let k = i; k <= j; k++) mx = Math.max(mx, X.c[k] / b[k] / r0);
    obs.push({ X, id, i, t, fw: Math.log(X.c[j] / b[j] / r0), fu: Math.log(X.c[j] / X.c[i]), mx, gone }); } }
console.log('наблюдений', obs.length, 'монет', new Set(obs.map((o) => o.id)).size);
{ const byT = {}; for (const o of obs) (byT[o.t] = byT[o.t] || []).push(o.fw); const mt = {}; for (const t in byT) mt[t] = PF.q(byT[t], 0.5); for (const o of obs) o.ex = o.fw - mt[o.t]; } // избыток к медиане того же месяца
const dead = (o) => o.gone || o.fw < Math.log(0.25), fals = (o) => o.fw > Math.log(2) || o.mx >= 3;
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length), med = (a) => PF.q(a, 0.5);
function rep(nm, f) { const A = obs.filter((o) => f(o.X, o.i)); if (!A.length) { console.log(nm.padEnd(44), '—'); return; }
  const coins = new Set(A.map((o) => o.id)).size, byYear = {}; for (const o of A) { const y = D(o.t).slice(0, 4); byYear[y] = (byYear[y] || 0) + 1; }
  // первое срабатывание по монете
  const first = new Map(); for (const o of A) if (!first.has(o.id) || first.get(o.id).t > o.t) first.set(o.id, o); const F = [...first.values()];
  const fl = F.filter(fals).map((o) => o.X.name + D(o.t).slice(2, 7));
  console.log(`${nm.padEnd(44)} n ${String(A.length).padStart(5)} (${String(coins).padStart(3)} мон) смерть ${(100 * A.filter(dead).length / A.length).toFixed(0).padStart(3)}% ложн ${(100 * A.filter(fals).length / A.length).toFixed(0).padStart(3)}% fw ср ${mean(A.map((o) => o.fw)).toFixed(2).padStart(6)} мед ${med(A.map((o) => o.fw)).toFixed(2).padStart(6)} изб мед ${med(A.map((o) => o.ex)).toFixed(2).padStart(6)} доля ${(100 * A.length / obs.length).toFixed(0).padStart(2)}% | 1-е: смерть ${(100 * F.filter(dead).length / F.length).toFixed(0)}% ложн ${(100 * F.filter(fals).length / F.length).toFixed(0)}% fw ${mean(F.map((o) => o.fw)).toFixed(2)} | ${Object.entries(byYear).map(([y, k]) => y.slice(2) + ':' + k).join(' ')}`);
  if (fl.length && fl.length <= 14) console.log('      ложные (1-е):', fl.join(' ')); else if (fl.length) console.log('      ложные (1-е):', fl.length, 'напр.', fl.slice(0, 12).join(' '));
}
const I = (X, nm, i) => X.ind[nm][i];
rep('все наблюдения', () => true);
for (const R of [100, 150, 200, 300, 500]) rep(`ранг > ${R} (13 нед подряд)`, (X, i) => rkBest(X, i, 13) > R);
for (const R of [150, 200, 300]) rep(`ранг > ${R} 13 нед, а год назад ≤ 100`, (X, i) => rkBest(X, i, 13) > R && rkAgo(X, i, 52) <= 100);
for (const v of [0.003, 0.01, 0.02]) rep(`объём/капитализация 90 дн < ${v}`, (X, i) => I(X, 'vmc90', i) < v);
for (const v of [0.15, 0.25]) rep(`объём 90 дн < ${v} максимума за год`, (X, i) => I(X, 'liq90', i) < v);
for (const v of [50, 70, 85]) rep(`к BTC за 365 дн < −${v}%`, (X, i) => I(X, 'rel365', i) < -v);
for (const v of [80, 90]) rep(`к BTC за 730 дн < −${v}%`, (X, i) => I(X, 'rel730', i) < -v);
for (const v of [90, 95, 98]) rep(`к BTC от максимума < −${v}%`, (X, i) => I(X, 'rbdd', i) > v);
for (const v of [90, 95]) rep(`к BTC от макс. < −${v}% и новый 365-дн. минимум (30 дн)`, (X, i) => I(X, 'rbdd', i) > v && I(X, 'lowb', i) <= 30);
rep('новый 365-дн. минимум к BTC (30 дн)', (X, i) => I(X, 'lowb', i) <= 30);
rep('нет 365-дн. отскока: минимум к BTC ≤ 30 дн и rel365 < −70', (X, i) => I(X, 'lowb', i) <= 30 && I(X, 'rel365', i) < -70);
for (const R of [200, 300]) rep(`ранг > ${R} 13 нед и rel365 < −70`, (X, i) => rkBest(X, i, 13) > R && I(X, 'rel365', i) < -70);
for (const R of [200, 300]) rep(`ранг > ${R} 13 нед и объём < 0,25 макс.`, (X, i) => rkBest(X, i, 13) > R && I(X, 'liq90', i) < 0.25);
rep('rel365 < −50 и объём < 0,25 (imp10 lag365_liq)', (X, i) => I(X, 'rel365', i) < -50 && I(X, 'liq90', i) < 0.25);
for (const a of [3, 5]) rep(`возраст > ${a} лет и к BTC от макс. < −90%`, (X, i) => I(X, 'age', i) > a * 365 && I(X, 'rbdd', i) > 90);
rep('ранг > 200 13 нед, к BTC от макс. < −95%', (X, i) => rkBest(X, i, 13) > 200 && I(X, 'rbdd', i) > 95);
rep('ранг > 300 13 нед, к BTC от макс. < −95%', (X, i) => rkBest(X, i, 13) > 300 && I(X, 'rbdd', i) > 95);
