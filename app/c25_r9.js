/* c25 круг 8–9: уточнение П1 и рыночные ряды из рядов монет (ширина) — только подбор (отбор ≤ 2024-06-30; ряды ликвидаций ≤ 2022-12-31). node c25_r9.js a|b|plb */
const Q = require('./c25_lib.js'), I = require('./c25_ind.js'), { FAM } = require('./c25_r5.js'); const { mul, sg } = Q; const [, , part = 'a', NP = '20'] = process.argv;
const by = (ids, g) => ({ act: (a, c) => (ids.includes(c.r.id) ? mul(a, g(c)) : a) });
const oi = (c) => I.get(c.X, 'p_oivol')[c.j], ma = (c, k = 'a_oivol') => I.mkt(c.X, k)[c.j], F = [11, 12];
function A() { const L = []; const add = (nm, o) => L.push([nm, o]);
  for (const m of [1.5, 2]) { add(`только страх < 40 ×${m}`, by([11], (c) => (oi(c) < .2 ? m : 1))); add(`только страх < 52 ×${m}`, by([12], (c) => (oi(c) < .2 ? m : 1))); }
  for (const s of [.5, 1, 1.5]) add(`плавно: 1 + ${s} × (0,5 − место), не ниже 1`, by(F, (c) => { const v = oi(c); return v >= 0 ? Math.max(1, 1 + s * (0.5 - v) * 2) : 1; })), add(`плавно в обе стороны: 1 + ${s} × (0,5 − место)`, by(F, (c) => { const v = oi(c); return v >= 0 ? Math.max(.25, 1 + s * (0.5 - v)) : 1; }));
  for (const th of [.3, .35, .4]) add(`рынок: среднее место OI/оборот < ${th} → ×1,5`, by(F, (c) => (ma(c) < th ? 1.5 : 1)));
  for (const th of [.1, .2, .3]) add(`рынок: место среднего < ${th} → ×1,5`, by(F, (c) => (ma(c, 'p_a_oivol') < th ? 1.5 : 1)));
  add('монета < 0,2 и рынок < 0,3', by(F, (c) => (oi(c) < .2 && ma(c, 'p_a_oivol') < .3 ? 1.5 : 1))); add('монета < 0,2 или рынок < 0,2', by(F, (c) => (oi(c) < .2 || ma(c, 'p_a_oivol') < .2 ? 1.5 : 1)));
  add('контроль: место OI (olev) < 0,2', by(F, (c) => (I.get(c.X, 'p_olev')[c.j] < .2 ? 1.5 : 1))); add('П1 (как есть)', by(F, (c) => (oi(c) < .2 ? 1.5 : 1)));
  for (const [nm, k, op, v] of [['BTC к SMA200 < 1', 'btcath', '>', 0], ['BTC ниже макс. < 40%', 'btcath', '<', 40], ['BTC ниже макс. > 40%', 'btcath', '>', 40]]) add(`П1 и ${nm}`, by(F, (c) => (oi(c) < .2 && (op === '<' ? c.X.ind[k][c.j] < v : c.X.ind[k][c.j] > v) ? 1.5 : 1)));
  return L; }
const LQ = ['p_flushb', 'p_sqb', 'p_a_L7', 'p_a_L30', 'p_a_S7', 'p_aim7', 'p_aim30'], LV = ['p_washb', 'p_acc', 'p_a_oivol', 'p_a_oc7', 'p_a_oc30', 'p_a_ls7', 'p_a_dv7', 'p_a_tp7', 'p_a_olev'];
function Bv() { const L = []; for (const k of [...LV, ...LQ]) for (const fam in FAM) for (const [op, th] of [['<', .2], ['>', .8]]) for (const m of [.5, 1.5]) L.push([`${fam} ×${m}: ${k} ${op} ${th}`, by(FAM[fam], (c) => { const v = ma(c, k); return (op === '<' ? v < th : v > th) ? m : 1; }), LQ.includes(k) ? '2022-12-31' : '2024-06-30']); return L; }
module.exports = { by, oi, ma, F, A, Bv };
if (require.main === module) (async () => { const V = part === 'a' ? A() : Bv();
  if (part !== 'plb') { const r = await Q.run('r9' + part, V.map(([nm, o, end]) => ({ nm, o, m: 'cut', c: { end: end || '2024-06-30' } }))); if (!Q.main) return; const lg = Q.log('r9' + part + 's'); r.sort((a, b) => b.T - a.T); lg(`вариантов ${r.length}; T > 0 у ${r.filter((x) => x.T > 1e-9).length}`); for (const x of part === 'a' ? r : r.slice(0, 22)) lg(`${x.nm.padEnd(60)} T ${sg(x.T)} ${x.up}/${x.dn} из ${x.n}`); return; }
  const N = +NP; if (process.env.C25_P) { const [k, n] = process.env.C25_P.split('/').map(Number); for (let s = 1 + k; s <= N; s += n) { I.mktShift(120 + Math.floor((s / (N + 1)) * 2000)); const b = { lev: [-9], liq: [-9] }; for (const [nm, o, end] of Bv()) { const c = Q.cut(Q.V(o), { end }), g = end[3] === '2' ? 'liq' : 'lev'; if (c.T > b[g][0]) b[g] = [c.T, nm]; } process.send([s, b]); } process.exit(0); }
  const cp = require('child_process'); await Promise.all([0, 1, 2, 3].map((k) => new Promise((ok) => { const c = cp.fork(__filename, process.argv.slice(2), { env: { ...process.env, C25_P: k + '/4' }, stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }); c.on('message', (m) => require('fs').appendFileSync(Q.D + 'r9_plb.txt', JSON.stringify(m) + '\n')); c.on('exit', ok); }))); })();
