/* c12 диагностика: какие монеты задают строгую (худшая половина / худшая монета) на экзамене и 50 сл. под F75p. */
const B = require('./c12_lib.js'); B.tee('diag3');
const { BR } = B.P.baseline();
for (const g of ['ex', 'rnd']) for (const s of ['all', 'big', 'alt', 'meme']) {
  const a = BR[g].filter((x) => s === 'all' || x.seg === s); if (!a.length) continue;
  const hs = a.flatMap((x) => [[x.h1, x.name, 'h1'], [x.h2, x.name, 'h2']]).sort((p, q) => p[0] - q[0]).slice(0, 3);
  const fs = a.map((x) => [x.f, x.name]).sort((p, q) => p[0] - q[0]).slice(0, 2);
  console.log(g, s, 'n', a.length, 'худш. половины:', hs.map((h) => `${h[1]} ${h[2]} ${h[0].toFixed(1)}`).join('; '), '| худш:', fs.map((f) => `${f[1]} ${f[0].toFixed(1)}`).join('; '),
    '| в плюсе', a.filter((x) => x.f > 0).length, 'полов. в плюсе', a.flatMap((x) => [x.h1, x.h2]).filter((v) => v > 0).length);
}
