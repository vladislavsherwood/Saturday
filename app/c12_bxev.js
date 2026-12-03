/* c12: дни-кандидаты скальпа для сверки ценами биржи — минимум дня ≤ 0,88 × закрытие вчера или позавчера (уровни от −12%), по монетам чистых групп и пользователя.
   Пишет scratchpad/c12/bx_events.json: [{ nm, days: [дни T (кандидат, накануне, за 2 дня)] }]. */
const B = require('./c12_lib.js'); const fs = require('fs');
const seen = new Set(), out = []; let ne = 0;
const all = [...['sel', 'ex', 'rnd', 'n100'].flatMap((g) => B.L.G[g]), ...B.MINEX()];
for (const X of all) { if (seen.has(X.name)) continue; seen.add(X.name); const d = new Set();
  for (let i = 2; i < X.n; i++) if (X.ind.age[i - 1] >= 55 && X.l[i] <= 0.88 * Math.max(X.c[i - 1], X.c[i - 2])) { ne++; for (const k of [0, 1, 2]) d.add(X.t[i - k]); }
  out.push({ nm: X.name, days: [...d].sort((a, b) => a - b) }); }
fs.writeFileSync(B.LOG + 'bx_events.json', JSON.stringify(out));
console.log('монет', out.length, 'событий', ne, 'месяцев ~', out.reduce((s, o) => s + new Set(o.days.map((t) => new Date(t * 864e5).toISOString().slice(0, 7))).size, 0));
console.log(out.map((o) => o.nm).join(' '));
