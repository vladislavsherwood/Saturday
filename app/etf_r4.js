/* etf, круг 4: проверка кандидата А «страх ×1,5 при притоке в ETF за 10 дн > 0,76 млрд $, возраст монеты > 540 дн» (круг 3: +0,067 ✔).
   Плато по порогу / окну / нормировке / множителю / возрасту; сдвиг публикации s = 2; без каждого эпизода; по годам; 20 ротаций контроля. Лог scratchpad/etf/r4.txt */
const E = require('./etf_lib.js'), { C } = E;
E.tee('r4');
const F = ['fear'];
const A = (k = 'ef_s10', v = 0.76, m = 1.5, age = 540) => E.famM(F, (I, j) => I[k][j] > v && I.age[j] > age, m);
const base = E.V('А: страх ×1,5 при ef_s10 > 0,76, возраст > 540', A());
console.log('плато: порог ef_s10 × множитель');
for (const v of [0, 0.4, 1.0, 1.5, 2.5]) for (const m of [1.25, 1.5, 2]) E.V(`ef_s10 > ${v} ×${m}`, A('ef_s10', v, m));
E.V('ef_s10 > 0,76 ×2', A('ef_s10', 0.76, 2));
console.log('плато: окно и нормировка');
for (const [k, v] of [['ef_s5', 0.4], ['ef_s5', 1], ['ef_s20', 1.33], ['ef_s20', 2.5], ['ef_p10', 0.6], ['ef_p10', 1.2], ['ef_m10', 4], ['ef_m10', 8], ['ef_z10', 0], ['ef_z10', 0.5], ['ef_ex10', 0.76], ['ef_ib10', 0.6]]) E.V(`${k} > ${v} ×1,5`, A(k, v));
console.log('плато: возраст');
for (const a of [450, 630, 730, 1000]) E.V(`возраст > ${a}`, A('ef_s10', 0.76, 1.5, a));
console.log('сдвиг публикации s = 2 (поток дня D известен с D + 2)');
E.setFlows({ s: 2 }); const s2 = E.V('А при s = 2', A()); for (const v of [0.4, 1.0]) E.V(`ef_s10 > ${v} при s = 2`, A('ef_s10', v)); E.setFlows({ s: 1 });
console.log('без эпизода (добавка выключена в окне)');
for (const [nm, [a, b]] of Object.entries(E.EPS)) { C.setWindow(a, b); E.V(`без ${nm}`, A()); }
for (const y of ['2024', '2025', '2026']) { C.setWindow(y + '-01-01', y + '-12-31'); E.V(`без ${y} года`, A()); }
// только один год: выключить везде, кроме года
const only = (y) => E.famM(F, (I, j) => I.ef_s10[j] > 0.76 && I.age[j] > 540 && C.L.day(I.t[j]).startsWith(y), 1.5);
C.setWindow('1900-01-01', '1900-01-02');
for (const y of ['2024', '2025', '2026']) E.V(`только ${y}`, only(y));
console.log('контроль: 20 ротаций ряда (43…214 торговых дней)');
const rs = []; for (let k = 0; k < 20; k++) { const rot = 43 + Math.round((k * 171) / 19); E.setFlows({ rot }); const r = E.run(`рот ${rot}`, E.pol(A()), { quiet: true }); rs.push({ rot, d: r.dseg.all, n: r.n100.m, ok: !r.w, ok2: r.ok }); }
E.setFlows({ rot: 0 });
const ds = rs.map((x) => x.d).sort((a, b) => a - b), ns = rs.map((x) => x.n).sort((a, b) => a - b);
console.log(rs.map((x) => `${x.rot}:${C.sg(x.d)}${x.ok ? '✔' : '✗'}/${C.sg(x.n)}`).join(' '));
console.log(`ротации: доход мед ${C.sg(ds[10])}, 90-й ${C.sg(ds[17])}, макс ${C.sg(ds[19])}; реальный ${C.sg(base.dseg.all)} — выше ${rs.filter((x) => x.d < base.dseg.all).length} из 20; ✔ строгая у ${rs.filter((x) => x.ok).length}/20, все пункты ★ у ${rs.filter((x) => x.ok2).length}/20; 100н мед ${C.sg(ns[10])}, макс ${C.sg(ns[19])} (реальный ${C.sg(base.n100.m)})`);
