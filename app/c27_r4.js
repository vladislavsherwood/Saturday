/* c27 круг 4: полный стенд — строгая, 100 новых, половины. */
const S = require('./c27_stand.js'); const { F, dc, P0, full, line } = S; const W = require('./c26_wf.js'); const V = Object.entries(F).map(([nm, f]) => ({ nm, d: f ? dc(f) : S.softOf, P: P0 })); V.push({ nm: 'К круглые', d: S.hard.dec, P: W.K_ });
(async () => { const r = await S.pmap(V, (v) => full(v.nm, v.d, v.P)); const lg = S.log('r4'); V.forEach((v, i) => lg(line(v.nm, r[i]))); require('fs').writeFileSync(S.D + 'r4.json', JSON.stringify(Object.fromEntries(V.map((v, i) => [v.nm, r[i]])))); })();
