/* c11 круг 15: складывается ли F75p с другими принятыми надстройками: c9o-best (157 правил), ×1,5 на −60% основной лесенки (круг 2), W15 на основной лесенке. */
const B = require('./c11_lib.js'); B.tee('r15');
const CA = require('./c11_cands.js'); const { sg } = B;
const C9O = { ...B.L.clone(), rules: require('./found/c9o-best.json').rules.map(({ act, conds }) => ({ act, conds: conds.map((x) => ({ ...x })) })) };
const polL = (o) => ({ ...B.C.polW, ...o });
const show = (nm, S, polS, polPF) => { const r = B.C.run(nm, S, polS, { w: 34, quiet: true }); const sx = B.strictG(r.RS); const p = B.pf(polPF, { S });
  console.log(`${r.s} || экз+50 ${sx.length ? '✗ ' + sx.slice(0, 2).join(',') : '✔'}\n   ${p.txt}`); };
show('c9o-best', C9O, B.C.polW, B.C.polW);
show('c9o-best + доп. лесенки (F75p)', C9O, polL({ wickX: CA.X3(0.75) }), polL({ wickX: CA.X3(0.75) }));
const lv = B.W0.lv, m60 = [[lv[0][0], lv[0][1]], [lv[1][0], lv[1][1]], [lv[2][0], lv[2][1] * 1.5]];
B.scr('F75p + основная −60% ×1,5', B.pv({ wick: { lv: m60 }, wickX: CA.X3(0.75) }), { w: 34 });
B.scr('F75p + основная W15', B.pv({ wick: { lv: B.scl(1.5) }, wickX: CA.X3(0.75) }), { w: 34 });
B.scr('F75p + основная ×1,5/1/1,5', B.pv({ wick: { lv: [[lv[0][0], lv[0][1] * 1.5], [lv[1][0], lv[1][1]], [lv[2][0], lv[2][1] * 1.5]] }, wickX: CA.X3(0.75) }), { w: 34 });
