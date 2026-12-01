/* c9o, круг 2: упрощения — удалить каждое из 23 правил (день уходит следующему правилу), выключить каждый множитель / слой, объединить множители.
   Сначала подбор (отбор h1); на непросмотренных — только те, что на подборе ≥ −0,002 (критерий упрощения: доход ≥ −0,005, строгая ✔, 100н ≥ 0 и лучше ≥ хуже).
   Лог scratchpad/c9o/r2.txt, данные r2.json */
const fs = require('fs');
const Q = require('./c9o_lib.js'), P0 = Q.P0;
Q.tee('r2');
const V = [];
for (let k = 0; k < 23; k++) V.push([`без правила ${k + 1} «${Q.NAMES[k]}»`, { ...Q.deep(P0), order: P0.order.filter((x) => x !== k) }]);
const S = (path, v) => Q.setp(P0, path, v);
V.push(['без сегмента rel (×1)', Q.setp(S('seg.rel', 1), 'seg.relMeme', 1)], ['rel мема = rel (×1,25)', S('seg.relMeme', 1.25)], ['без «как крупная» на страхе', S('seg.cbFear', 1)],
  ['без «как крупная» на qt', S('seg.cbQt', 1)], ['без «как крупная» на вершине', S('seg.cbTop', 1)], ['без альта на вершине', S('seg.altTop', 1)], ['без мема на эйфории', S('seg.euphMeme', 1)],
  ['без К1', S('k1.m', 1)], ['без К-V', S('kv.on', 0)], ['без hv2 (×1)', Q.setp(S('hv.m1', 1), 'hv.m2', 1)], ['hv2 одним уровнем ×1,5', S('hv.m2', 1.5)], ['hv2 одним уровнем ×2 (> 110)', Q.setp(S('hv.m1', 2), 'hv.m2', 2)],
  ['без К-D', S('kd.m', 1)], ['без К-D на эйфорию', S('kde.m', 1)], ['без К4 и цикла', S('k4c.m', 1)], ['без «У»', S('u.m', 1)],
  ['qt и вершина: одна доля крупных ×1,5', P0], ['без пампа 250 и 275 (один памп 300)', { ...Q.deep(P0), order: P0.order.filter((x) => x !== 18 && x !== 19) }],
  ['без отложенной паники (k = 1)', S('defer.k', 1)], ['без надбавки отложенной (m = 1)', S('defer.m', 1)], ['без фитилей', Q.setp(P0, 'wick.lv', [])],
  ['фитили: два уровня (−25/−40)', Q.setp(P0, 'wick.lv', [[0.25, 0.15], [0.4, 0.25]])], ['фитили: один уровень −25 → 25%', Q.setp(P0, 'wick.lv', [[0.25, 0.25]])]);
const out = []; let nh = 0;
for (const [nm, P] of V) {
  const j = Q.JP(P); const o = { nm, j: j.j, u: j.u, d: j.d, seg: [j.big, j.alt, j.meme], rules: Q.compile(P).rules.length };
  let s = `${nm.padEnd(46)} подбор ${Q.sg(j.j)} ${j.u}/${j.d} (к ${Q.sg(j.big)} а ${Q.sg(j.alt)} м ${Q.sg(j.meme)}) | список ${o.rules}`;
  if (j.j >= -0.002) { const h = Q.holdP(P); nh++; o.h = { exrnd: h.exrnd, strict: h.strict, n100: h.n100, h2: h.h2, m81: h.m81, ok: h.ok }; o.simp = h.exrnd >= -0.005 && !h.strict.length && h.n100.m >= 0 && h.n100.u >= h.n100.d; s += ` || ${h.s}${o.simp ? ' ⇒ упрощение ✔' : ''}`; }
  console.log(s); out.push(o);
}
console.log(`вариантов: ${V.length}, на непросмотренных: ${nh}`);
fs.writeFileSync(Q.LOG + 'r2.json', JSON.stringify(out));
