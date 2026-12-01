// c9n: сводка портфельного набора: node c9n_pfagg.js <набор> [шардов=4] → таблица в scratchpad/c9n/pf_<набор>.txt
const fs = require('fs'); const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c9n/';
const set = process.argv[2], nsh = +(process.argv[3] || 4);
const base = {}, v = {}; for (let s = 0; s < nsh; s++) { const o = JSON.parse(fs.readFileSync(LOG + `pf_${set}_${s}.json`, 'utf8')); Object.assign(base, o.base); for (const k in o.v) Object.assign((v[k] = v[k] || {}), o.v[k]); }
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); const k = (s.length - 1) * p, f = Math.floor(k); return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (k - f); };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const sg = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
const out = []; const P = (s) => { console.log(s); out.push(s); };
const ids = Object.keys(base).filter((k) => k !== '-1');
const ub = base['-1'];
P(`набор ${set}: случайных портфелей ${ids.length}; основа (combo8 по монетам): медиана стартов — медиана по портфелям ${q(ids.map((k) => base[k].med), 0.5).toFixed(3)} (×${Math.exp(q(ids.map((k) => base[k].med), 0.5)).toFixed(2)} к вложенному), p10 ${q(ids.map((k) => base[k].p10), 0.5).toFixed(3)}`);
if (ub) P(`пользователь, основа: медиана ${ub.med.toFixed(3)} (×${Math.exp(ub.med).toFixed(2)}), p10 ${ub.p10.toFixed(3)} (×${Math.exp(ub.p10).toFixed(2)}), h1 ${ub.h1.toFixed(3)}, h2 ${ub.h2.toFixed(3)}, стартов ${ub.n}`);
P('вариант | случайные: Δмед ср / медиана / лучше-хуже / худшие 10% портфелей | Δp10 ср | Δh1 ср / Δh2 ср || пользователь: Δмед / Δp10 / Δh1 / Δh2 | ок');
const res = {};
for (const nm in v) { const d = ids.map((k) => v[nm][k].med - base[k].med), dp = ids.map((k) => v[nm][k].p10 - base[k].p10), d1 = ids.filter((k) => isFinite(base[k].h1) && isFinite(v[nm][k].h1)).map((k) => v[nm][k].h1 - base[k].h1), d2 = ids.filter((k) => isFinite(base[k].h2)).map((k) => v[nm][k].h2 - base[k].h2);
  const u = v[nm]['-1'], du = u ? [u.med - ub.med, u.p10 - ub.p10, u.h1 - ub.h1, u.h2 - ub.h2] : [NaN, NaN, NaN, NaN];
  const up = d.filter((x) => x > 0.001).length, dn = d.filter((x) => x < -0.001).length;
  const ok = mean(d) > 0 && q(d, 0.5) > 0 && up > dn && mean(dp) >= -0.01 && q(d, 0.1) >= -0.05 && du[0] > 0 && du[1] >= -0.01 && mean(d1) >= -0.005 && mean(d2) >= -0.005 && du[2] >= -0.005 && du[3] >= -0.005;
  res[nm] = { d: mean(d), dm: q(d, 0.5), up, dn, w10: q(d, 0.1), dp: mean(dp), d1: mean(d1), d2: mean(d2), du, ok };
  P(`${nm.padEnd(44)} | ${sg(mean(d))} / ${sg(q(d, 0.5))} / ${up}-${dn} / ${sg(q(d, 0.1))} | ${sg(mean(dp))} | ${sg(mean(d1))} / ${sg(mean(d2))} || ${du.map(sg).join(' / ')} | ${ok ? '★' : '✗'}`); }
fs.writeFileSync(LOG + `pf_${set}.txt`, out.join('\n') + '\n'); fs.writeFileSync(LOG + `pf_${set}_sum.json`, JSON.stringify(res));
