/* c32 круг 1: 16 мер — предсказывают ли доход следующих 90 дней сверх рынка и беты; плацебо по лучшей из 16. */
const I = require('./c32_ic.js'); const { P, ALL, NM, WS, HS, series, stat, spread, part, inTune, inExam, mean, nw, corr, yOf, permIx, sg, LAG, D, T } = I; const fs = require('fs'); const out = []; const lg = (s) => { console.log(s); out.push(s); };
const f = (o) => `${sg(o.m)} (${sg(o.t, 1)})`; const R = {};
lg('наблюдений ' + P.reduce((s, e) => s + e.id.length, 0) + ', недель ' + P.length);
for (const m of ALL) { const o = (R[m] = {}); o.b = series(m, 'm', 'b', 90); o.st = stat(o.b, 90); o.x = stat(series(m, 'm', 'x', 90), 90); const sp = spread(m, 'm', 90), s1 = spread(m, 'm', 90, 0.01); o.sp = [mean(part(sp, (e) => inTune(e, 90)).filter(isFinite)), mean(part(sp, inExam).filter(isFinite)), mean(part(s1, (e) => inTune(e, 90)).filter(isFinite)), mean(part(s1, inExam).filter(isFinite))];
  o.s = [180, 365].map((h) => stat(series(m, 'm', 's', h), h)); o.yr = {}; for (let y = 2018; y <= 2026; y++) o.yr[y] = mean(part(o.b, (e) => e.t >= T(y + '-01-01') && e.t < T(y + 1 + '-01-01')).filter(isFinite));
  o.cells = WS.flatMap((W) => HS.map((h) => nw(series(m, W, 'b', h), LAG(h)).m)); o.hz = HS.map((h) => stat(series(m, 'm', 'b', h), h)); }
lg('\nмера | IC 90 дн сверх беты: всё (t) | подбор | проверка | сверх рынка: подбор | проверка | трети, доход 90 дн: подбор / проверка / без 1% лучших | счёт combo8 180 дн: подбор / проверка; 365: подбор / проверка');
for (const m of ALL) { const o = R[m]; lg(`${m} ${NM[m].padEnd(26)} | ${f(o.st.all)} | ${f(o.st.tune)} | ${f(o.st.exam)} | ${f(o.x.tune)} | ${f(o.x.exam)} | ${o.sp.map((x) => sg(100 * x, 1) + '%').join(' / ')} | ${f(o.s[0].tune)} / ${f(o.s[0].exam)}; ${f(o.s[1].tune)} / ${f(o.s[1].exam)}`); }
lg('\nпо годам (IC 90 дн сверх беты): ' + [2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026].join(' ')); for (const m of ALL) lg(m + ' ' + Object.values(R[m].yr).map((x) => sg(x, 2)).join(' ') + '  >0: ' + Object.values(R[m].yr).filter((x) => x > 0).length);
lg('\nокно × горизонт (30/90/180 дн), IC всё время'); for (const m of ALL) lg(m.padEnd(3) + WS.map((W, a) => W + ': ' + HS.map((h, b) => sg(R[m].cells[a * 3 + b], 3)).join('/')).join('  ') + `  | t по h: ${R[m].hz.map((x) => sg(x.all.t, 1)).join('/')}`);
// плацебо
const NP = 500, max = [], mx1 = [], per = Object.fromEntries(ALL.map((m) => [m, 0])); const LT = LAG(90); const real = Object.fromEntries(ALL.map((m) => [m, R[m].st.all]));
const Y = P.map((_, k) => yOf(k, 'b', 90));
for (let s = 0; s < NP; s++) { const ix = permIx(s); let a = 0, b = -9; for (const m of ALL) { const v = P.map((e, k) => { if (!Y[k]) return NaN; const c = WS.map((W) => corr(e.m[W][m], Y[k], ix[k])).filter(isFinite); return c.length ? mean(c) : NaN; }); const z = nw(v, LT); a = Math.max(a, Math.abs(z.m)); b = Math.max(b, z.m); if (Math.abs(z.m) >= Math.abs(real[m].m)) per[m]++; } max.push(a); mx1.push(b); }
max.sort((x, y) => x - y); mx1.sort((x, y) => x - y); lg(`\nплацебо (${NP}): лучший |IC| из 16: середина ${max[NP / 2].toFixed(3)}, 95% ${max[Math.floor(NP * .95)].toFixed(3)}; лучший плюс: 95% ${mx1[Math.floor(NP * .95)].toFixed(3)}`);
for (const m of ALL) lg(`${m} IC ${sg(real[m].m)}: сам по себе p ${(per[m] / NP).toFixed(3)}; с поправкой на 16 мер p ${(max.filter((x) => x >= Math.abs(real[m].m)).length / NP).toFixed(3)}`);
fs.writeFileSync(D + 'r1.txt', out.join('\n'));
