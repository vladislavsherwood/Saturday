/* c26 круг 1: карта хрупкости — каждый логический порог ±2,5 / 5 / 10% и ±1 / 2 / 5 п.п. дней. */
const Q = require('./c26_lib.js'); const { TH, TH0, mk, shiftV, evalP, P0, T, USER, sg, D } = Q; const fs = require('fs');
const BTC = USER[0].X, from = T('2018-01-01'), COIN = ['up90', 'hvv', 'rel180', 'corr180', 'vol180', 'beta180'], VC = new Map();
function vals(ind) { if (!VC.has(ind)) { const o = []; for (const X of COIN.includes(ind) ? USER.map((u) => u.X) : [BTC]) for (let i = 0; i < X.n; i++) if (X.t[i] >= from && isFinite(X.ind[ind][i])) o.push(X.ind[ind][i]); VC.set(ind, o.sort((a, b) => a - b)); } return VC.get(ind); }
function ppV(k, d) { const { ind, op, v } = TH[k], s = vals(ind); let c = 0; while (c < s.length && s[c] < v) c++; const pLow = c / s.length, p = op === '<' ? pLow : 1 - pLow, np = p + d; if (np <= 0.002 || np >= 0.998) return null; const f = op === '<' ? np : 1 - np, i = Math.min(s.length - 1, Math.max(1, Math.round(f * s.length))); return (s[i - 1] + s[i]) / 2; }
const PC = [-0.1, -0.05, -0.025, 0.025, 0.05, 0.1], PP = [-0.05, -0.02, -0.01, 0.01, 0.02, 0.05]; const list = [{ k: null }];
for (const k in TH) { for (const x of PC) list.push({ k, m: '%', x, v: shiftV(k, x) }); if (TH[k].ind) for (const x of PP) { const v = ppV(k, x); if (v != null) list.push({ k, m: 'pp', x, v }); } }
if (require.main === module) (async () => {
  const lgOn = Q.main; const r = await Q.pmap(list, (o) => { const e = evalP(o.k ? mk({ th: { [o.k]: o.v } }) : P0); return { med: e.med, p10: e.p10, wide: e.wide, xm: e.x.reduce((s, y) => s + y, 0) / e.x.length }; });
  const b = r[0], lg = Q.log('r1'), out = {}; lg(`база ${b.med.toFixed(3)} / ${b.p10.toFixed(3)} / широкая ${b.wide.toFixed(3)}; вариантов ${list.length - 1}`);
  list.forEach((o, i) => { if (!o.k) return; const e = (out[o.k] = out[o.k] || { '%': {}, pp: {} }); e[o.m][o.x] = { v: +o.v.toFixed(4), dm: +(r[i].med - b.med).toFixed(4), dp: +(r[i].p10 - b.p10).toFixed(4), dw: +(r[i].wide - b.wide).toFixed(4), dxm: +(r[i].xm - b.xm).toFixed(4) }; });
  fs.writeFileSync(D + 'r1.json', JSON.stringify(out)); const f = (x) => (x ? `${sg(x.dm, 2)}/${sg(x.dw, 2)}` : '—').padStart(12);
  lg('порог'.padEnd(52) + ' Δмедиана/Δширокая при ' + PC.map((x) => (x * 100 + '%').padStart(12)).join('') + ' | п.п. дней ' + PP.map((x) => sg(x * 100, 0).padStart(12)).join(''));
  for (const k in out) lg(`${(k + ' ' + TH[k].nm).slice(0, 52).padEnd(52)} ${PC.map((x) => f(out[k]['%'][x])).join('')} | ${PP.map((x) => f(out[k].pp[x])).join('')}`);
})();
module.exports = { ppV, vals };
