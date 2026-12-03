/* c11: сводка синтетических историй (scratchpad/c11/boot_<tag>_*.jsonl): по каждой истории средний лог к DCA по монетам; Δ к combo8; доля историй ≥ combo8; p10; по сегментам; h2. */
const fs = require('fs'); const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c11/';
const tag = process.argv[2] || 'main';
const rows = fs.readdirSync(LOG).filter((f) => f.startsWith(`boot_${tag}_`) && f.endsWith('.jsonl')).flatMap((f) => fs.readFileSync(LOG + f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const names = Object.keys(rows[0].v).filter((k) => k !== 'c8');
const out = [`историй ${rows.length}, монет в истории ≈ ${Math.round(mean(rows.map((r) => r.names.length)))}`];
const lvl = (r, k, seg, part = 'v') => mean(r[part][k].filter((_, i) => !seg || r.seg[i] === seg));
out.push(`combo8: ур. ср ${mean(rows.map((r) => lvl(r, 'c8'))).toFixed(3)} p10 ${q(rows.map((r) => lvl(r, 'c8')), 0.1).toFixed(3)}`);
for (const k of names) {
  const d = rows.map((r) => lvl(r, k) - lvl(r, 'c8')), dh = rows.map((r) => lvl(r, k, null, 'h2') - lvl(r, 'c8', null, 'h2'));
  const coinD = rows.flatMap((r) => r.v[k].map((v, i) => v - r.v.c8[i]));
  const segs = ['big', 'alt', 'meme'].map((s) => `${s} ${mean(rows.map((r) => lvl(r, k, s) - lvl(r, 'c8', s))).toFixed(3)}`).join(' ');
  const pk = q(rows.map((r) => lvl(r, k)), 0.1) - q(rows.map((r) => lvl(r, 'c8')), 0.1);
  out.push(`${k}: Δ ср ${mean(d).toFixed(3)} p10 ${q(d, 0.1).toFixed(3)} p90 ${q(d, 0.9).toFixed(3)} | историй ≥ combo8 ${Math.round(100 * d.filter((v) => v >= 0).length / d.length)}% | p10 уровня − p10 combo8 ${pk.toFixed(3)} | [${segs}] | худшие 10% монет Δ ${q(coinD, 0.1).toFixed(3)} | h2 Δ ср ${mean(dh).toFixed(3)}, историй ≥ ${Math.round(100 * dh.filter((v) => v >= 0).length / dh.length)}%`);
}
console.log(out.join('\n')); fs.writeFileSync(LOG + `boot_${tag}_agg.txt`, out.join('\n') + '\n');
