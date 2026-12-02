// c9n, круг 4: разбор хвоста портфельного механизма — худшие и лучшие портфели по Δ медианы (node c9n_tail.js <набор> '<вариант>')
const fs = require('fs'); const D = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c9n/';
const set = process.argv[2], nm = process.argv[3];
const base = {}, v = {}; for (let s = 0; s < 4; s++) { const o = JSON.parse(fs.readFileSync(D + `pf_${set}_${s}.json`)); Object.assign(base, o.base); Object.assign(v, o.v[nm]); }
const F = require('/home/user/Saturday/app/c9n_pf.js'); const P = F.randPorts(200);
const rows = Object.keys(base).filter((k) => k !== '-1').map((k) => ({ k, d: v[k].med - base[k].med, dp: v[k].p10 - base[k].p10, b: base[k].med, names: P[k].map((c) => c.X.name + (c.X.t[c.X.n - 1] < F.TEND - 5 ? '†' : '')).join(' ') }));
rows.sort((a, b) => a.d - b.d);
for (const r of [...rows.slice(0, 15), ...rows.slice(-5)]) console.log(r.d.toFixed(3), r.dp.toFixed(3), 'осн', r.b.toFixed(2), r.names);
