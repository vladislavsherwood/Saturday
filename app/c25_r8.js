/* c25 круг 7: проверка точек П1, П2, Л1, Л2, К1 (полный стенд, портфель, на день позже) и соседи. */
const Q = require('./c25_lib.js'), { mod, newR } = require('./c25_r5.js'), I = require('./c25_ind.js'); const both = (...a) => ({ act: a.filter((x) => x.act).reduce((f, g) => (f ? (x, c) => g.act(f(x, c), c) : g.act), null), edit: (rs) => a.filter((x) => x.edit).reduce((r, x) => x.edit(r), rs) });
const fear = (k, op, th, m) => mod('страхпрод', k, op, th, m), flush = (th = .98, s = .5, r = -10, k = 'p_L7') => newR(1 + s, [[k, '>', th], ...(r ? [['@r7', '<', r]] : [])], 3, 'buy');
const PTS = { 'П1 страх ×1,5 при OI/оборот < 20%': fear('p_oivol', '<', .2, 1.5), 'П2 вынос ×0,5 при OI 7 дн < 20%': mod('вынос', 'p_oc7', '<', .2, .5), 'Л1 смыв лонгов 7 дн > 98% → купить 50%': flush(), 'Л2 страх ×1,5 при ликв. шортов 3 дн > 80%': fear('p_S3', '>', .8, 1.5), 'К1 = П1 + Л1': both(fear('p_oivol', '<', .2, 1.5), flush()) };
module.exports = { PTS, fear, flush, both };
if (require.main === module) { const L = Object.entries(PTS).map(([nm, o]) => ({ nm, o, late: 1 }));
  for (const t of [.1, .15, .25, .3]) L.push({ nm: `  П1 порог ${t}`, o: fear('p_oivol', '<', t, 1.5) }); for (const m of [1.25, 2]) L.push({ nm: `  П1 ×${m}`, o: fear('p_oivol', '<', .2, m) });
  for (const t of [.95, .97, .99]) L.push({ nm: `  Л1 порог ${t}`, o: flush(t) }); for (const s of [.1, .25, 1]) L.push({ nm: `  Л1 доля ${s}`, o: flush(.98, s) }); for (const r of [0, -5, -15, -20]) L.push({ nm: `  Л1 цена ${r}%`, o: flush(.98, .5, r) });
  Q.run('r8', L); }
