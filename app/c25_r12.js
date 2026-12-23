/* c25 круг 12: сочетания — только подбор (все подмножества из 5 частей). */
const Q = require('./c25_lib.js'), { P3 } = require('./c25_r10.js'), { P2, P7 } = require('./c25_r11.js'), { mod } = require('./c25_r5.js'), { both } = require('./c25_r8.js');
const FA = mod('фанд+эйф+альт', 'p_oivol', '>', .8, 1.5), FB = mod('разворот', 'p_oivol', '>', .8, .5); const parts = { П3: P3, П2: P2, П7: P7, Ф: FA, Р: FB }, K = Object.keys(parts); const mk = (ks) => ({ act: both(...ks.map((k) => parts[k])).act });
module.exports = { parts, mk, FA, FB };
if (require.main === module) { const L = []; for (let m = 1; m < 32; m++) { const ks = K.filter((_, i) => m & (1 << i)); L.push({ nm: ks.join('+'), o: mk(ks), m: 'cut' }); } Q.run('r12', L).then((r) => { if (Q.main) { console.log('---'); for (const x of r.sort((a, b) => b.T - a.T).slice(0, 12)) console.log(x.nm.padEnd(20), Q.sg(x.T), x.up + '/' + x.dn, 'худшая монета', Q.sg(Math.min(...x.r.map((y) => y[1])))); } }); }
