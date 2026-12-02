/* c9n, круг 10: итог по кандидату «взнос к отстающим» (xmom g −1, 30 дн, раз в 7 дн, предел ×2) на портфеле пользователя: по монетам (старт 2018-01-01 и 2025-01-01, итог — конец ряда,
   худший из сдвигов 0/1 по портфелю), веса взноса СЕЙЧАС (последняя дата ряда), и сколько раз за историю вес монеты упирался в предел. Лог r10.txt */
const F = require('./c9n_pf.js'); const { N, M, USER } = F; const PT = require('./c9n_port.js'); const { C, T, L } = N;
N.tee('r10');
const cand = () => M.xmom(-1, 30, 7, 2)();
for (const from of ['2018-01-01', '2022-01-01', '2025-01-01']) {
  const res = {}; for (const lag of [0, 1]) { res[lag] = { b: PT.port(USER, C.mini, N.POLU, { t0: T(from), lag }), x: PT.port(USER, C.mini, N.POLU, { t0: T(from), lag, mech: cand() }) }; }
  const w = [0, 1].reduce((a, l) => (Math.log(res[l].x.val / res[l].x.inv) - Math.log(res[l].b.val / res[l].b.inv) < Math.log(res[a].x.val / res[a].x.inv) - Math.log(res[a].b.val / res[a].b.inv) ? l : a), 0);
  const { b, x } = res[w];
  console.log(`старт ${from} (сдвиг ${w}, худший): портфель ${(b.val / b.inv).toFixed(2)}× → ${(x.val / x.inv).toFixed(2)}× вложенного (лог ${N.C.sg(Math.log(x.val / x.inv) - Math.log(b.val / b.inv))}); вложено ${Math.round(b.inv)} = ${Math.round(x.inv)}`);
  console.log('  по монетам (стоимость / вложено): ' + b.per.map((p, k) => { const q = x.per.find((z) => z.name === p.name); return `${p.name} ${(p.val / p.inv).toFixed(2)}× (${Math.round(p.inv)}) → ${(q.val / q.inv).toFixed(2)}× (${Math.round(q.inv)})`; }).join(', '));
}
// сейчас: веса взноса на последний день (лог-рост за 30 дн к медиане портфеля)
const last = Math.min(...USER.map((c) => c.X.t[c.X.n - 1])); const r = {};
for (const c of USER) { const X = c.X; const i = X.t.indexOf ? Array.from(X.t).lastIndexOf(last) : -1; if (i >= 30) r[X.name] = Math.log(X.c[i] / X.c[i - 30]); }
const md = F.q(Object.values(r), 0.5); let sb = 0, sf = 0; const f = {}; for (const c of USER) { const v = r[c.X.name]; f[c.X.name] = v == null ? 1 : Math.max(0.5, Math.min(2, Math.exp(-(v - md)))); sb += c.w; sf += c.w * f[c.X.name]; }
console.log(`\nсейчас (${L.day(last)}): лог-рост за 30 дн, медиана портфеля ${md.toFixed(3)}; взнос $ в день при сумме ${sb} (базовые веса → по кандидату):`);
console.log('  ' + USER.map((c) => `${c.X.name} ${r[c.X.name] != null ? (100 * (Math.exp(r[c.X.name]) - 1)).toFixed(0) + '%' : '—'}: ${c.w} → ${(c.w * f[c.X.name] * sb / sf).toFixed(2)}`).join(', '));
