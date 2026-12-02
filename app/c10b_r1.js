/* c10b круг 1: опись дефектов данных и сравнение способов чистки по вкладу ловушки для фитилей в combo8 (research/c10b_journal.md). Лог scratchpad/c10b/r1.txt */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P } = N;
const CL = require('./c10b_clean.js');
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/';
fs.mkdirSync(LOG, { recursive: true }); const OUT = LOG + 'r1.txt'; fs.writeFileSync(OUT, '');
const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const F = require('./c9n_pf.js');
const GS = ['sel', 'ex', 'rnd', 'n100'];
const all = []; { const seen = new Set(); for (const g of [...GS, 'mine']) for (const X of L.G[g]) if (!seen.has(X)) { seen.add(X); all.push(X); } }
// 1. опись
log('=== опись дефектов (все монеты стенда, включая mine) ===');
log('монета группа дней | мин<0,3 мин<0,4 мин<0,5 | макс>2,5 | скачки | заморозка | нули | badWick c9n | причины');
let nb = 0;
for (const X of all) { const s = CL.scan(X), w = CL.why(X), bw = F.badWick(X); if (!w.length && !bw && s.low5 < 3 && s.high < 3) continue; if (w.length) nb++;
  log(`${X.name} ${X.grp} ${X.n} | ${s.low3} ${s.low} ${s.low5} | ${s.high} | ${s.spike} | ${s.stale} | ${s.bad} | ${bw ? 'да' : '—'} | ${w.join('; ') || '—'}`); }
const bad = all.filter((X) => CL.isBad(X)), bw = all.filter((X) => F.badWick(X));
log(`сбойных по c10b: ${bad.length} (из них badWick c9n: ${bad.filter((X) => F.badWick(X)).length}); badWick c9n: ${bw.length}; новые: ${bad.filter((X) => !F.badWick(X)).map((X) => X.name + '/' + X.grp).join(', ')}`);
log('по группам (сбойных / всего): ' + GS.map((g) => `${g} ${L.G[g].filter((X) => CL.isBad(X)).length}/${L.G[g].length}`).join(', '));
// 2. вклад ловушки по способам чистки
const C8 = N.C8, polW = C.polW, polN = { ...polW, wick: null };
const L1 = (e) => Math.log1p(e / 100);
const E = (X, S, pol) => Math.min(P.edge(X, S, 0, 'full', false, pol).e, P.edge(X, S, 1, 'full', false, pol).e);
const q = F.q, mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const badSet = new Set(bad.map((X) => X.name));
function wickContrib(tag) {
  const rows = []; for (const X of all) { if (X.grp === 'mine') continue; rows.push({ X, d: L1(E(X, C8, polW)) - L1(E(X, C8, polN)), w: L1(E(X, C8, polW)) }); }
  const b = rows.filter((r) => badSet.has(r.X.name)), g = rows.filter((r) => !badSet.has(r.X.name));
  log(`${tag.padEnd(22)} | сбойные (${b.length}): ср ${mean(b.map((r) => r.d)).toFixed(3)} мед ${q(b.map((r) => r.d), 0.5).toFixed(3)} | чистые (${g.length}): ср ${mean(g.map((r) => r.d)).toFixed(3)} мед ${q(g.map((r) => r.d), 0.5).toFixed(3)}` +
    ' | по группам ср (все): ' + GS.map((gg) => `${gg} ${mean(rows.filter((r) => r.X.grp === gg).map((r) => r.d)).toFixed(3)}`).join(' '));
  return new Map(rows.map((r) => [r.X.name + '/' + r.X.grp, r]));
}
log('\n=== вклад ловушки в combo8 (лог с ловушкой − без, худший из сдвигов 0/1, вся история) ===');
const R0 = wickContrib('исходные данные');
const RC = {};
for (const thr of [0.3, 0.4, 0.5]) { CL.apply(L.G, { mode: 'clip', thr }); RC[thr] = wickContrib(`обрезка thr ${thr}`); }
CL.apply(L.G, { mode: 'none' });
// изменение у чистых монет при обрезке
for (const thr of [0.3, 0.4, 0.5]) { let mx = 0, nm = ''; for (const [k, r] of RC[thr]) { if (badSet.has(r.X.name)) continue; const dd = Math.abs(r.w - R0.get(k).w); if (dd > mx) { mx = dd; nm = k; } }
  log(`обрезка ${thr}: наибольшее изменение итога чистой монеты ${mx.toFixed(4)} (${nm})`); }
log('\nсбойные монеты: вклад ловушки исходно → обрезка 0,3 / 0,4 / 0,5');
for (const [k, r] of R0) if (badSet.has(r.X.name)) log(`${k} ${r.d.toFixed(2)} → ${RC[0.3].get(k).d.toFixed(2)} / ${RC[0.4].get(k).d.toFixed(2)} / ${RC[0.5].get(k).d.toFixed(2)}`);
// 3. лог итога combo8 по группам: исходные / без сбойных
log('\n=== combo8 (лог к DCA) по группам: среднее и медиана — все монеты / без сбойных ===');
for (const g of GS) { const a = L.G[g].map((X) => R0.get(X.name + '/' + g).w), c = L.G[g].filter((X) => !badSet.has(X.name)).map((X) => R0.get(X.name + '/' + g).w);
  log(`${g}: ${a.length} ср ${mean(a).toFixed(3)} мед ${q(a, 0.5).toFixed(3)} | без сбойных ${c.length} ср ${mean(c).toFixed(3)} мед ${q(c, 0.5).toFixed(3)}`); }
const r = CL.apply(L.G, { mode: 'drop' });
log('\nисключено (drop): ' + r.excluded.map((e) => `${e.name}/${e.grp} [${e.why}]`).join('; '));
fs.writeFileSync(LOG + 'r1_excluded.json', JSON.stringify(r.excluded, null, 1));
