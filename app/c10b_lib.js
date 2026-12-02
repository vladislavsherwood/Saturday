/* c10b: общие помощники части 2 (смесь версий). Стенд c9n_lib (все индикаторы c8), чистая выборка (c10b_clean.js, исключение 28 монет), версии списками правил, политика polW у всех.
   rep(имя, spec) — строка отчёта смеси к основе (combo8): медианы отбор/экз/50 сл, доход (Σ лог-медиан) по сегментам, строгая, 100 новых, половины, 81 — как C.run.
   spec = { Ss: [списки], mx: { mode, … } } (см. c10b_mix.js); одиночная версия — { Ss: [S], mx: { mode: 'mean' } }. */
const fs = require('fs');
const N = require('./c9n_lib.js'), { L, C, P } = N; const Z = P.Z;
const CL = require('./c10b_clean.js'); const MX = require('./c10b_mix.js');
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/c10b/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }
const ld = (f) => { const S = L.clone(C.S6); S.rules = require('./found/' + f).rules.map((r) => JSON.parse(JSON.stringify({ act: r.act, conds: r.conds }))); return S; };
const V = { c4: ld('combo4-best.json'), c5: ld('combo5-best.json'), c6: ld('combo6-best.json'), c7: ld('combo7-draft.json'), c8: ld('combo8-draft.json'), c9o: ld('c9o-best.json') };
const pol = C.polW;
const CLEAN = CL.apply(L.G, { mode: 'drop' });
P.setBaseline(V.c8, pol);
const G3 = ['sel', 'ex', 'rnd'];
const L1 = (e) => Math.log1p(e / 100);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const sg = (x) => (x >= 0 ? '+' : '') + x.toFixed(3);
const cache = new Map();
const key = (spec) => JSON.stringify({ k: spec.Ss.map((S) => Object.keys(V).find((n) => V[n] === S) || 'x'), mx: { ...spec.mx, btc: undefined, trace: undefined } });
function evalSpec(spec) {
  const k = key(spec); if (cache.has(k)) return cache.get(k);
  const R = MX.evc(L.G, spec.Ss, pol, spec.mx, G3), R1 = MX.evc(L.G, spec.Ss, pol, spec.mx, ['n100'], ['full']);
  const o = { R, RS: Z.sum(R), R1 }; cache.set(k, o); return o;
}
const one = (S) => ({ Ss: [S], mx: { mode: 'mean' } });
let BASE = one(V.c8);
function setBase(spec) { BASE = spec; }
function rep(nm, spec, o = {}) {
  const b = evalSpec(o.base || BASE), x = evalSpec(spec), BS = b.RS, RS = x.RS;
  const d = (s) => Z.inc(RS, s) - Z.inc(BS, s), w = Z.SEGS.map((s) => Z.strict(RS, BS, s).map((v) => s + ':' + v).join(',')).filter(Boolean).join(' | ');
  const n1 = Z.mlog(x.R1, b.R1, 'all', ['n100']), m81 = Z.mlog(x.R, b.R, 'all', G3);
  const hv = {}; for (const h of ['h1', 'h2']) { let s = 0; for (const g of G3) s += L1(med(x.R[g].map((y) => y[h]))) - L1(med(b.R[g].map((y) => y[h]))); hv[h] = s; }
  // хвост по монетам: худшие 10% Δ лога (81 + 100 новых) и средний лог 100 новых / 50 случ.
  const dd = []; for (const g of G3) x.R[g].forEach((y, i) => dd.push(L1(y.f) - L1(b.R[g][i].f))); x.R1.n100.forEach((y, i) => dd.push(L1(y.f) - L1(b.R1.n100[i].f)));
  const ds = dd.sort((p, q) => p - q), p10 = ds[Math.floor(ds.length * 0.1)];
  const r = { nm, dseg: { all: d('all'), big: d('big'), alt: d('alt'), meme: d('meme') }, w, n100: n1, m81, hv, p10, x };
  r.ok = !w && r.dseg.all > 0 && n1.m > 0 && n1.u > n1.d && hv.h1 >= -0.005 && hv.h2 >= -0.005;
  r.s = `${nm.padEnd(o.w || 34)} ${G3.map((g) => Math.round(RS[g].all.med)).join('/')} | ${sg(r.dseg.all)} к${sg(r.dseg.big)} а${sg(r.dseg.alt)} м${sg(r.dseg.meme)} ${w ? '✗' : '✔'} | 100н ${sg(n1.m)} ${n1.u}/${n1.d} | пол ${sg(hv.h1)}/${sg(hv.h2)} | 81 ${sg(m81.m)} ${m81.u}/${m81.d} | p10Δ ${sg(p10)}` + (r.ok ? ' ★' : '') + (w ? ' | ' + w.slice(0, 110) : '');
  return r;
}
const BY = {}; for (const g of [...G3, 'n100', 'mine']) for (const X of L.G[g]) BY[X.name] = BY[X.name] || X;
module.exports = { N, L, C, P, Z, CL, MX, V, pol, CLEAN, G3, L1, med, sg, tee, LOG, evalSpec, rep, one, setBase, BY, ld };
