/* c10b круг 7–9: сводка синтетических историй. Аргумент: tag (main). Читает scratchpad/c10b/boot_<tag>_*.jsonl, пишет r8_<tag>.txt.
   По каждой стратегии: средний лог к DCA по монетам в истории → распределение по историям (среднее, p5, p10, медиана); Δ к combo8 по историям (среднее, медиана, p10, доля ≥ 0);
   то же по второй половине синтетики; худшие 10% монет по Δ внутри истории (медиана по историям); по сегментам — средняя Δ. */
const fs = require('fs');
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/';
const tag = process.argv[2] || 'main';
const rows = fs.readdirSync(LOG).filter((f) => f.startsWith(`boot_${tag}_`) && f.endsWith('.jsonl')).flatMap((f) => fs.readFileSync(LOG + f, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse));
const OUT = LOG + `r8_${tag}.txt`; fs.writeFileSync(OUT, ''); const log = (...a) => { const s = a.join(' '); console.log(s); fs.appendFileSync(OUT, s + '\n'); };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, f3 = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
const names = Object.keys(rows[0].v);
log(`историй ${rows.length} (${tag}); монет в истории: мед ${q(rows.map((r) => r.names.length), 0.5)}; блоков: мед ${q(rows.map((r) => r.blocks), 0.5)}`);
for (const part of ['v', 'h2']) {
  log(`\n=== ${part === 'v' ? 'вся синтетическая история' : 'вторая половина синтетики'}: средний лог к DCA по монетам → по историям ===`);
  log('стратегия | ср | p5 | p10 | мед || Δ к combo8: ср | мед | p10 | p90 | доля ≥ 0 || худшие 10% монет по Δ (мед по ист.) | к / а / м (ср Δ)');
  for (const nm of names) {
    const lv = rows.map((r) => mean(r[part][nm])), d = rows.map((r) => mean(r[part][nm].map((x, i) => x - r[part].c8[i])));
    const tail = rows.map((r) => q(r[part][nm].map((x, i) => x - r[part].c8[i]), 0.1));
    const segd = ['big', 'alt', 'meme'].map((s) => mean(rows.map((r) => { const ix = r.seg.map((g, i) => (g === s ? i : -1)).filter((i) => i >= 0); return ix.length ? mean(ix.map((i) => r[part][nm][i] - r[part].c8[i])) : 0; })));
    log(`${nm.padEnd(8)} | ${mean(lv).toFixed(3)} | ${q(lv, 0.05).toFixed(3)} | ${q(lv, 0.1).toFixed(3)} | ${q(lv, 0.5).toFixed(3)} || ${f3(mean(d))} | ${f3(q(d, 0.5))} | ${f3(q(d, 0.1))} | ${f3(q(d, 0.9))} | ${(100 * d.filter((x) => x >= -1e-9).length / d.length).toFixed(0)}% || ${f3(q(tail, 0.5))} | ${segd.map(f3).join(' / ')}`);
  }
}
// p10 разности уровней: p10(смесь) − p10(combo8) — пункт 2 критерия
log('\n=== пункт 2 критерия: p10(стратегия) − p10(combo8) по историям | мед − мед | доля историй ≥ combo8 (вся / h2) ===');
for (const nm of names) { const a = rows.map((r) => mean(r.v[nm])), b = rows.map((r) => mean(r.v.c8)), a2 = rows.map((r) => mean(r.h2[nm])), b2 = rows.map((r) => mean(r.h2.c8));
  const sh = rows.filter((r, i) => a[i] >= b[i] - 1e-9).length / rows.length, sh2 = rows.filter((r, i) => a2[i] >= b2[i] - 1e-9).length / rows.length;
  const ok = q(a, 0.1) - q(b, 0.1) >= 0.02 && q(a, 0.5) - q(b, 0.5) >= -0.005 && sh >= 0.5;
  log(`${nm.padEnd(8)} | p10 ${f3(q(a, 0.1) - q(b, 0.1))} | мед ${f3(q(a, 0.5) - q(b, 0.5))} | ≥ combo8 ${(100 * sh).toFixed(0)}% | h2: p10 ${f3(q(a2, 0.1) - q(b2, 0.1))} мед ${f3(q(a2, 0.5) - q(b2, 0.5))} ≥ ${(100 * sh2).toFixed(0)}%${ok ? ' ✔' : ''}`); }
