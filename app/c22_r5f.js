/* c22 круг 5е: точка без мемов (подбор тот же +0,220) — снимает ли мемный провал строгой. */
const B = require('./c22_lib.js'); B.tee('r5f');
const { mk } = require('./c22_r5.js');
const P0 = { up: 1, dn: 1.5, side: 's', nomeme: true };
B.scr('×1,5 после промахов, без мемов', mk(P0), { w: 30 });
const r = B.stand('x', mk(P0)); const { BS } = B.P.baseline();
for (const g of ['ex', 'rnd']) for (const s of ['all', 'big', 'alt', 'meme']) if (r.RS[g][s]) console.log(g, s, JSON.stringify(r.RS[g][s]).slice(0, 300), '| base', JSON.stringify(BS[g][s]).slice(0, 300));
