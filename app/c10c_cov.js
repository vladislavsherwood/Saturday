/* c10c, круг 1: охват расписаний — монеты по группам, годы событий (клиффы ≥ 1% / начала линейного выпуска ≥ 1% за 30 дн) с ценой. */
const N = require('./c10c_lib.js');
N.tee('cov');
const G = {}; for (const X of N.ALL) (G[X.grp] = G[X.grp] || []).push(X);
const yr = (t) => new Date(t * 864e5).getUTCFullYear();
for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine', 'bn']) {
  const xs = G[g] || [], has = xs.filter(N.HAS), cl = {}, li = {};
  for (const X of has) { const U = N.ULC[X.name], t0 = X.ind.t[0], t1 = X.ind.t[X.n - 1];
    for (const e of U.ev) if (e.pct >= 1 && e.t >= t0 && e.t <= t1) cl[yr(e.t)] = (cl[yr(e.t)] || 0) + 1;
    for (const e of U.lev) if (e.t >= t0 && e.t <= t1) li[yr(e.t)] = (li[yr(e.t)] || 0) + 1; }
  const ys = (o) => Object.keys(o).sort().map((y) => `${y}:${o[y]}`).join(' ');
  console.log(`${g.padEnd(5)} монет ${xs.length}, с расписанием ${has.length} (сбойные: ${has.filter((X) => X.bad).map((X) => X.name).join(' ') || '—'}) | клиффы ≥1%: ${ys(cl)} | начала линейного: ${ys(li)}`);
  console.log('      ', has.map((X) => X.name).join(' '));
}
for (const s of ['ENA', 'PUMP', 'HYPE', 'LIT', 'PENGU', 'FARTCOIN', 'USELESS', 'ZEC', 'XMR', 'DOGE', 'PEPE', 'SOL', 'ETH', 'BTC']) {
  const U = N.ULC[s]; if (!U) { console.log(s, '— нет в DefiLlama'); continue; }
  const now = N.T('2026-12-02'), k = now - U.d0, c = (d) => U.cum[Math.min(U.cum.length - 1, Math.max(0, k + d))];
  const nx = U.ev.filter((e) => e.t > now && e.t <= now + 180 && e.pct >= 0.5).map((e) => `${new Date(e.t * 864e5).toISOString().slice(0, 10)} ${e.pct.toFixed(2)}% ${e.typ}`);
  const ln = U.lev.filter((e) => e.t > now - 60 && e.t <= now + 180).map((e) => `${new Date(e.t * 864e5).toISOString().slice(0, 10)} лин ${e.pct.toFixed(1)}%/30дн ${e.typ}`);
  console.log(`${s.padEnd(6)} разлочено ${(c(0) * 100).toFixed(1)}% max; навес 30/90/180 дн: +${((c(30) / c(0) - 1) * 100).toFixed(1)}% / +${((c(90) / c(0) - 1) * 100).toFixed(1)}% / +${((c(180) / c(0) - 1) * 100).toFixed(1)}% | клиффы ≥0,5% до 180 дн: ${nx.slice(0, 6).join(', ') || '—'} ${ln.join(', ')}`);
}
