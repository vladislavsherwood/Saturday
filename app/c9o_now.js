/* c9o: что говорят правила сейчас — решение на завтра (по последнему дню стенда) у монет пользователя: combo8 и кандидат (мини + политика). Лог scratchpad/c9o/now.txt */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('now');
const P = JSON.parse(fs.readFileSync(Q.LOG + 'cand.json', 'utf8')).A;
const dec = (Pp, X, j) => { const S = Q.miniOf(Pp), pol = Q.polOf(Pp); for (const r of S.rules) { if (r.conds.every((cd) => { const v = X.ind[cd.ind] ? X.ind[cd.ind][j] : NaN; return cd.op === '<' ? v < cd.v : v > cd.v; })) { const a = pol.c7_act({ X, j, a: r.act, q: 0, r }); return { k: r.id, a }; } } return { k: -1, a: 1 }; };
const txt = (d) => (d.k < 0 ? 'нет сигнала (взнос)' : `${Q.NAMES[d.k]} → ${d.a < 0 ? 'продать ' + (-d.a * 100).toFixed(1) + '%' : d.a > 1 ? 'купить ' + ((d.a - 1) * 100).toFixed(1) + '% резерва' : d.a < 1e-3 ? 'копить' : 'только взнос'}`);
for (const [nm, X] of [...Q.MINE.map((nm) => [nm, Q.C.BY[nm]]), ['LIT*', Q.lit()]]) { if (!X) continue; const j = X.n - 1; const a = dec(Q.P0, X, j), b = dec(P, X, j);
  console.log(`${nm} (${Q.L.day(X.t[j])}): combo8 — ${txt(a)}; кандидат — ${txt(b)}${a.a !== b.a ? '  ← отличие' : ''} | hvv ${Math.round(X.ind.hvv[j])}, up90 ${Math.round(X.ind.up90[j])}%`); }
const B = Q.C.BY.BTC, j = B.n - 1; console.log(`рынок: btcath ${(+B.ind.btcath[j]).toFixed(1)}% ниже максимума, usdt ${(+B.ind.usdt[j]).toFixed(3)}, op_dvp ${(+B.ind.op_dvp[j]).toFixed(2)}, страх ${B.ind.fng[j]}`);
