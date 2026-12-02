/* c10d: портфель пользователя (14 монет, веса ETH/SOL 3, USELESS/FARTCOIN 1, остальные 2) на рядах CMC c10d; основа против правил выхода набора <set>;
   какие монеты и когда правило продало; состояние признаков у монет пользователя сегодня. node app/c10d_user.js <set> [step=30] */
const PF = require('./c10d_pf.js'); const SETS = require('./c10d_sets.js'); const Z = PF.Z; const { T, D } = Z;
const [set = 'r4', step = '30'] = process.argv.slice(2); Z.tee('user_' + set);
const IDS = { BTC: 1, ETH: 1027, SOL: 5426, XMR: 328, DOGE: 74, PEPE: 24478, ENA: 30171, ZEC: 1437, PENGU: 34466, PUMP: 36507, LIT: 39125, HYPE: 32196, USELESS: 36828, FARTCOIN: 33597 };
const UW = { ETH: 3, SOL: 3, USELESS: 1, FARTCOIN: 1 };
const USER = Object.entries(IDS).map(([nm, id]) => ({ X: Z.coin(id), w: UW[nm] || 2 }));
const mechs = SETS[set](PF); const st = PF.starts('2018-01-01', '2026-05-15', +step);
const one = (t0, t1, mf) => { let w = Infinity, ex = null; for (const lag of [0, 1]) { const r = PF.port(USER, Z.C.mini, Z.N.POLU, { t0, t1, lag, mech: mf ? mf() : null }); const v = Math.log(r.val / r.inv); if (v < w) { w = v; ex = r.ex; } } return { v: w, ex }; };
const s3 = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
const base = st.map((t) => one(t, Infinity, null).v), bh1 = st.filter((t) => t <= T('2021-07-01')).map((t) => one(t, PF.H1END, null).v);
const sm = (a, h1) => ({ med: PF.q(a, 0.5), p10: PF.q(a, 0.1), h2: PF.q(a.filter((_, k) => st[k] >= PF.H2FROM), 0.5), h1: PF.q(h1, 0.5) });
const B = sm(base, bh1);
console.log(`основа: медиана ${B.med.toFixed(3)} (×${Math.exp(B.med).toFixed(2)}), p10 ${B.p10.toFixed(3)}, h1 ${B.h1.toFixed(3)}, h2 ${B.h2.toFixed(3)}`);
for (const nm in mechs) { const R = st.map((t) => one(t, Infinity, mechs[nm])), h1 = st.filter((t) => t <= T('2021-07-01')).map((t) => one(t, PF.H1END, mechs[nm]).v), M = sm(R.map((r) => r.v), h1);
  const exs = {}; R.forEach((r, k) => { for (const e of r.ex) { const key = e.name + ' ' + D(e.t).slice(0, 7); exs[key] = (exs[key] || 0) + 1; } });
  console.log(`${nm.padEnd(44)} Δ мед ${s3(M.med - B.med)} Δ p10 ${s3(M.p10 - B.p10)} Δ h1 ${s3(M.h1 - B.h1)} Δ h2 ${s3(M.h2 - B.h2)} | выходы (дата: стартов): ${Object.entries(exs).sort().map(([k, n]) => k + ':' + n).join(', ') || '—'}`); }
// сегодня
const I = (X, k) => X.ind[k][X.n - 1];
console.log('\nсегодня (' + D(Z.TEND) + '): монета | место CMC | лучшее место за 13 нед | место год назад | объём 90 дн к макс. за год | объём/капитализация | к BTC за 365 дн | к BTC от максимума | дней с 365-дн. минимума к BTC');
for (const { X } of USER) { const i = X.n - 1; console.log(`${X.name.padEnd(9)} ${String(I(X, 'rank')).padStart(4)} ${String(PF.rkBest(X, i, 13)).padStart(4)} ${String(PF.rkAgo(X, i, 52)).padStart(4)} ${(I(X, 'liq90') || NaN).toFixed(2)} ${(I(X, 'vmc90') || NaN).toFixed(3)} ${Math.round(I(X, 'rel365'))}% ${Math.round(I(X, 'rbdd'))}% ${I(X, 'lowb')}`); }
// круг 10: насколько монеты пользователя близки к порогам правил выхода (по последнему недельному снимку CMC)
{ const SDn = Z.SD.length - 1; console.log('\nпороги на последний снимок ' + Z.SD[SDn] + ': монета | место | места за 13 нед (мин…макс) | недель подряд вне 200 / вне 300 | лучшее место за 104 нед | место 52 нед назад | «вне 300» (13 нед > 300 и было ≤ 100 за 2 г.) | «вне 200» | «падение 200»');
  for (const { X } of USER) { if (X.name === 'BTC') continue; const rk = Z.RK[X.id]; const last = Array.from(rk.slice(SDn - 12, SDn + 1)); const run = (r) => { let k = 0; for (let s = SDn; s >= 0 && rk[s] > r; s--) k++; return k; };
    let b104 = 999; for (let s = Math.max(0, SDn - 103); s <= SDn; s++) b104 = Math.min(b104, rk[s]); const ago = SDn >= 52 ? rk[SDn - 52] : 999;
    const f = (r) => (run(r) >= 13 && b104 <= 100 ? 'СРАБОТАЛО' : b104 > 100 ? 'не применимо (не было в 100)' : run(r) ? `${run(r)}/13 нед` : `нужно упасть с ${rk[SDn]} за ${r}`);
    console.log(`${X.name.padEnd(9)} ${String(rk[SDn]).padStart(4)} ${Math.min(...last)}…${Math.max(...last)} ${run(200)} / ${run(300)} ${b104} ${ago} | ${f(300)} | ${f(200)} | ${run(200) >= 13 && ago <= 100 ? 'СРАБОТАЛО' : ago > 100 ? 'не применимо' : run(200) + '/13 нед'}`); } }
