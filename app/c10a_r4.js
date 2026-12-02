/* c10a круг 4: продажа волатильности только в панику (высокая IV). Условие — своя ATM IV в верхних (1 − p) за 365 дн (c10_ivp > p), решение по вчерашнему дню.
   (а) путы на долю ρ резерва (sizeLock + unlock, долг паники не закладывается); (б) путы в день покупки из резерва (pp); (в) путы на долг отложенной паники (po);
   (г) покрытые коллы поверх позиции на долю θ монет (ov); (д) оба вместе (стрэнгл). */
const A = require('./c10a_lib.js'); A.tee('r4' + (process.argv[2] === 'k' ? '_kproxy' : '')); require('./c10a_cal_apply.js')(A, false, null, process.argv[2] === 'k' ? 'k' : 'reg');
let nv = 0; const res = [];
const go = (nm, o, pr) => { nv++; const d = A.delta(A.mkOpt(o, pr)); res.push([nm, A.mean(d), d]); console.log(A.line(nm, d)); return d; };
const hi = (p) => (X, j) => X.ind.c10_ivp[j] > p;
const SL = { sizeLock: 1, unlock: 1 };
console.log('--- (а) путы на резерв при высокой IV');
for (const p of [0.7, 0.8, 0.9]) for (const rho of [0.1, 0.2]) for (const [m, d] of [[0.1, 7], [0.2, 14], [0.2, 30], [0.3, 30]])
  go(`путы IV>p${p * 100} ρ${rho} −${m * 100}% ${d}д`, { idle: { rho, m, d, every: d, protect: 1, when: hi(p) }, ...SL });
console.log('--- (б) путы в день покупки из резерва, (в) путы на долг отложенной паники');
for (const [psi, m, d] of [[0.1, 0.1, 7], [0.2, 0.1, 14], [0.2, 0.2, 30]]) go(`пут-покупка IV>p80 ψ${psi} −${m * 100}% ${d}д`, { pp: { psi, m, d, protect: 1, once: 1, when: hi(0.8) }, ...SL });
for (const [psi, m, d] of [[0.5, 0.05, 7], [0.5, 0.1, 7], [1, 0.1, 14], [1, 0.2, 30]]) go(`пут-долг ψ${psi} −${m * 100}% ${d}д`, { po: { psi, m, d }, ...SL });
console.log('--- (г) коллы поверх позиции при высокой IV');
for (const p of [0.8, 0.9]) for (const th of [0.1, 0.25, 0.5]) for (const [m, d] of [[0.1, 7], [0.2, 30], [0.3, 30]])
  go(`коллы IV>p${p * 100} θ${th} +${m * 100}% ${d}д`, { ov: { theta: th, m, d, every: d, when: hi(p) } });
console.log('--- (д) стрэнгл: путы ρ0,1 + коллы θ0,25 при высокой IV');
for (const p of [0.8, 0.9]) for (const [m, d] of [[0.1, 7], [0.2, 30]]) go(`стрэнгл IV>p${p * 100} ±${m * 100}% ${d}д`, { idle: { rho: 0.1, m, d, every: d, protect: 1, when: hi(p) }, ov: { theta: 0.25, m, d, every: d, when: hi(p) }, ...SL });
console.log('вариантов', nv, '; лучшие:', res.sort((a, b) => b[1] - a[1]).slice(0, 6).map((x) => x[0] + ' ' + A.f3(x[1])).join('; '));
