/* c23: выгрузка дневного журнала базы (combo8 + F75p) для диагноза «где было рано»: портфель пользователя, старт 2018-01-01 и 2022-02-01, сдвиг 0.
   По дням: доля резерва, потрачено из резерва (семьи правил по BTC-решению), условие C (c18: BTC ниже максимума > 50% и резерв < 5%), решения BTC. → scratchpad/c23/base.json */
const B = require('./c22_lib.js'); const { PF, C, F75p, T, PT, P } = B; const fs = require('fs');
const pol = F75p, S = C.mini, coins = PF.USER;
const R0 = S.rules, FAM = (q) => (q >= 0 ? R0[q].f || ('r' + q) : '');
const out = {};
const X0 = C.BY.BTC;
out.btc = { t: [...X0.t], c: [...X0.c], l: [...X0.l], ath: [...X0.ind.btcath], fng: [...X0.ind.fng] };
{ const m = PT.mk(X0, S, 0, 0, pol); const a = [], q = [], R = PT.compile(X0, S.rules); for (let i = 0; i < X0.n; i++) { const p = m.peek(); a.push(p.a); q.push(p.q >= 0 ? `${R[p.q].r.f || ''}${R0.indexOf(R[p.q].r)}` : ''); m.step(10); } out.dec = { a, q }; }
for (const s0 of ['2018-01-01', '2022-02-01']) {
  const t0 = T(s0), st = coins.map(({ X }) => { let a = 0; while (a < X.n && X.t[a] < t0) a++; return a < X.n ? PT.mk(X, S, 0, a, pol) : null; });
  const rows = [], tmax = Math.max(...coins.map(({ X }) => X.t[X.n - 1]));
  for (let t = t0; t <= tmax; t++) { let sp = 0, so = 0, c0 = 0; const fm = {}; let cash = 0, val = 0, inv = 0;
    coins.forEach(({ X, w }, k) => { const s = st[k]; if (!s || s.i >= X.n || X.t[s.i] !== t) return; const pk = s.peek(); c0 += s.cash; s.step(w * 10); sp += s.spent; so += s.sold; if (s.spent > 0) { const f = pk.q >= 0 ? FAM(R0.indexOf(PT.compile(X, S.rules)[pk.q].r)) : 'wick/rel'; fm[f] = (fm[f] || 0) + s.spent; } });
    for (const s of st) if (s && s.inv) { cash += s.cash; val += s.val; inv += s.inv; }
    rows.push([t, c0, sp, so, cash / val, val / inv, fm]); }
  out['pf_' + s0] = rows;
}
fs.mkdirSync('/tmp/claude-0/s/340590105700/scratchpad/c23', { recursive: true });
fs.writeFileSync('/tmp/claude-0/s/340590105700/scratchpad/c23/base.json', JSON.stringify(out)); console.log('ok', X0.n);
