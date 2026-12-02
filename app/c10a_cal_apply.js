/* c10a: применить калибровку IV/спреда из cache/c10a_opt.json и scratchpad/c10a/cal.json (круг 1) к стенду c10a_lib. flat — улыбка = 1. */
const fs = require('fs');
module.exports = function apply(A, flat = false, src = null, proxy = 'reg') {
  const OPT = src || A.OPT; if (!OPT) return;
  const cal = JSON.parse(fs.readFileSync(__dirname + '/cache/c10a_cal.json', 'utf8'));
  const sm = {}; for (const cur of A.COINS) { const s = OPT.smile_all[cur] || OPT.smile_all.BTC; sm[cur] = A.ZK.map((z) => (s[String(z)] ? s[String(z)][0] : NaN)); for (let k = 0; k < sm[cur].length; k++) if (!isFinite(sm[cur][k])) sm[cur][k] = OPT.smile_all.BTC[String(A.ZK[k])][0]; }
  const tm = OPT.term.BTC, term = {}; for (const d of [3, 7, 14, 30, 60]) term[d] = tm[String(d)] ? tm[String(d)][0] / tm['30'][0] : 1;
  const k = {}; for (const cur of A.COINS) k[cur] = (cal[cur] && (cal[cur].k_pre2021 || cal[cur].k_all)) || cal.BTC.k_all; // до DVOL — коэффициент периода до 2021 (у SOL — весь период сделок)
  A.setIV({ rA: cal.BTC.rA, rAE: cal.ETH && cal.ETH.rA, k, smile: sm, flat, term, proxy, anchor: proxy === 'reg' });
  // спред: p75 эффективного полуспреда тейкера по |z| (2019–2025, медиана по годам, BTC и ETH)
  const ks = [0.5, 1.5, 2.5, 3.5], v = ks.map(() => []);
  for (const cur of ['BTC', 'ETH']) for (const [y, row] of Object.entries(OPT.spr[cur] || {})) if (y >= '2019') for (const [z, x] of Object.entries(row)) { const a = Math.abs(+z); const b = ks.findIndex((q) => a <= q); if (b >= 0 && x[2] >= 20) v[b].push(x[1]); }
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
  A.setSPR({ k: ks, v: v.map((a, i) => Math.max(0.02, isFinite(med(a)) ? med(a) : [0.03, 0.06, 0.1, 0.15][i])) });
  return { cal, spr: A.getSPR(), sm, term };
};
