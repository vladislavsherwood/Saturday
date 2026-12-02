/* c10d: сводка прогонов: node app/c10d_agg.js <файлы jsonl…> — по каждому механизму Δ к основе по жребиям (медиана стартов, p10, половины, когорты). */
const fs = require('fs'); const PF = require('./c10d_pf.js'); const q = PF.q;
const rows = process.argv.slice(2).flatMap((f) => fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const s3 = (x) => (x >= 0 ? '+' : '') + x.toFixed(3); const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const B = rows.map((r) => r.base);
console.log(`жребиев ${rows.length}; основа: медиана стартов (ср по жребиям) ${mean(B.map((b) => b.med)).toFixed(3)} (×${Math.exp(mean(B.map((b) => b.med))).toFixed(2)}), p10 ${mean(B.map((b) => b.p10)).toFixed(3)}, h1 ${mean(B.map((b) => b.h1)).toFixed(3)}, h2 ${mean(B.map((b) => b.h2)).toFixed(3)}; когорты ${['2018', '2021', '2022', '2024-25'].map((c) => c + ' ' + mean(B.map((b) => b.coh[c])).toFixed(2)).join(' ')}`);
const names = Object.keys(rows[0]).filter((k) => k !== 'p' && k !== 'base');
console.log('механизм | Δ мед ср / медиана / лучше–хуже / худшие 10% жребиев | Δ p10 | Δ h1 / Δ h2 | когорты 2018 / 2021 / 2022 / 2024-25');
for (const nm of names) { const d = rows.map((r) => r[nm].med - r.base.med), dp = rows.map((r) => r[nm].p10 - r.base.p10), d1 = rows.map((r) => r[nm].h1 - r.base.h1).filter(isFinite), d2 = rows.map((r) => r[nm].h2 - r.base.h2).filter(isFinite);
  const co = ['2018', '2021', '2022', '2024-25'].map((c) => s3(mean(rows.map((r) => r[nm].coh[c] - r.base.coh[c]).filter(isFinite))));
  console.log(`${nm.padEnd(34)} ${s3(mean(d))} / ${s3(q(d, 0.5))} / ${d.filter((x) => x > 1e-9).length}–${d.filter((x) => x < -1e-9).length} / ${s3(q(d, 0.1))} | ${s3(mean(dp))} | ${s3(mean(d1))} / ${s3(mean(d2))} | ${co.join(' / ')}`); }
