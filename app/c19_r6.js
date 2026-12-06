/* c19 круг 6: устойчивость лучших вариантов круга 5 — основа combo8 + F75p (c11-best), монеты пользователя по отдельности, «хуже закрытия — по закрытию» (нечестный потолок отбора). Лог r6.txt */
const { B, bpx, tee } = require('./c19_c8.js'); tee('r6');
const F75p = require('./c11_cands.js').ALL.F75p;
const keys = ['PV30y3k3', 'PV30y3k3_d12', 'PV60y4', 'PV60y4_d12', 'PV15y2k3_d12', 'OI30x0.5y2_d12', 'PV30y3k3_us', 'PV15y2k3_us_d12', 'OI15x1y1_us_d12'];
let nv = 0;
for (const [bn, base] of [['combo8+F75p', F75p]]) {
  console.log(`\n=== основа ${bn} ===`); B.scr(bn + ' (к combo8)', base); nv++;
  for (const th of [10, 21]) for (const k of keys) { B.scr(`${k} <${th}`, bpx(base, k, { th }), { base }); nv++; }
}
console.log('\n=== монеты пользователя (Δ лога к DCA-краю, худший сдвиг), основа combo8, страх < 10 ===');
for (const k of ['PV30y3k3_d12', 'PV60y4_d12', 'PV30y3k3_us']) { console.log(k, B.mineTxt(B.mine(bpx(B.POLU, k, { th: 10 })))); nv++; }
console.log('\n=== «только если каскад дешевле закрытия» (подсматривает в закрытие — потолок отбора, не правило) ===');
for (const k of ['PV30y3k3', 'PV30y3k3_d12']) { B.scr(`${k} <10 лучше закр.`, { ...B.POLU, bpx: (c) => Math.min(1, bpx(B.POLU, k, { th: 10 }).bpx(c)) }); nv++; }
console.log('вариантов', nv);
