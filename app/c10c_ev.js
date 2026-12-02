/* c10c, круги 2–3: событийный анализ вокруг клифф-разлоков. node c10c_ev.js [порог…]
   Доходность к BTC: лог(монета/BTC) между днями a и b относительно дня разлока; среднее сначала по монете, потом по монетам; перестановки дат (та же монета, случайные дни). */
const N = require('./c10c_lib.js');
const { T } = N;
N.tee('ev' + (process.env.KIND || ''));
const W = [[-30, -7], [-7, 0], [0, 7], [7, 30], [30, 60], [-30, 0], [0, 30], [0, 60]];
const B = N.BYN.BTC, bt = new Map(Array.from(B.ind.t, (t, i) => [t, B.c[i]]));
// дневные цены монеты по дате
function px(X) { const m = new Map(); for (let i = 0; i < X.n; i++) m.set(X.ind.t[i], X.c[i]); return m; }
const PXC = {}; for (const X of N.ALL) if (N.HAS(X)) PXC[X.name] = px(X);
function rel(name, t, a, b) { const m = PXC[name]; const p0 = m.get(t + a), p1 = m.get(t + b), b0 = bt.get(t + a), b1 = bt.get(t + b); return p0 > 0 && p1 > 0 && b0 > 0 && b1 > 0 ? Math.log(p1 / p0) - Math.log(b1 / b0) : NaN; }
// события: клиффы ≥ thr, разнесённые ≥ 14 дн (берём первое), цена есть с −30 по +60 (окна без цены — пропуск)
function events(thr, filt = () => true) {
  const out = [];
  for (const X of N.ALL) {
    if (!N.HAS(X) || X.bad || X.name === 'BTC') continue; const U = N.ULC[X.name], t0 = X.ind.t[0], t1 = X.ind.t[X.n - 1];
    let lastT = -1e9;
    for (const e of (process.env.KIND === 'lin' ? U.lev : U.ev)) { if (e.pct < thr || !filt(e, X)) continue; if (e.t - lastT < 14) continue; if (e.t - 30 < t0 + 30 || e.t > t1) continue; lastT = e.t; out.push({ X, name: X.name, grp: X.grp, t: e.t, pct: e.pct, typ: e.typ, mix: e.mix }); }
  }
  return out;
}
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
function stat(evs, w) { // средняя по монетам средних по событиям
  const by = {}; for (const e of evs) { const r = rel(e.name, e.t, w[0], w[1]); if (isFinite(r)) (by[e.name] = by[e.name] || []).push(r); }
  const cm = Object.entries(by).map(([k, v]) => [k, mean(v)]); return { m: mean(cm.map((x) => x[1])), nc: cm.length, ne: Object.values(by).reduce((s, v) => s + v.length, 0), cm };
}
// перестановки: каждой монете — столько же случайных дней из её истории (с ценой −30…+60), та же статистика
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
function perm(evs, w, R = 2000) {
  const obs = stat(evs, w).m; const by = {}; for (const e of evs) (by[e.name] = by[e.name] || []).push(e);
  let le = 0, vals = [];
  for (let r = 0; r < R; r++) {
    const cms = [];
    for (const nm in by) { const X = N.BYN[nm], a = X.ind.t[0] + 60, b = X.ind.t[X.n - 1] - Math.max(0, w[1]); if (b <= a) continue; const v = [];
      for (let k = 0; k < by[nm].length; k++) { const t = a + Math.floor(rnd() * (b - a)); const q = rel(nm, t, w[0], w[1]); if (isFinite(q)) v.push(q); } if (v.length) cms.push(mean(v)); }
    const m = mean(cms); vals.push(m); if (m <= obs) le++;
  }
  vals.sort((x, y) => x - y);
  return { obs, p: le / R, base: vals[Math.floor(R / 2)] };
}
const f = (x) => (isFinite(x) ? (x >= 0 ? '+' : '') + (x * 100).toFixed(1) : '  —');
const thrs = process.argv.slice(2).map(Number).filter((x) => x > 0); if (!thrs.length) thrs.push(1, 2, 5);
const R = +process.env.R || 1000;
console.log('Монет с расписанием (с ценой, чистых):', N.ALL.filter((X) => N.HAS(X) && !X.bad).length, ' сбойные минимумы среди них:', N.ALL.filter((X) => N.HAS(X) && X.bad).map((X) => X.name).join(' ') || '—');
for (const thr of thrs) {
  const sets = {
    все: () => true,
    'команда+инвесторы': (e) => (e.mix.team || 0) + (e.mix.inv || 0) >= 0.5,
    'экосистема/фонд': (e) => (e.mix.eco || 0) >= 0.5,
    'эмиссия/прочее': (e) => (e.mix.emis || 0) + (e.mix.unk || 0) >= 0.5,
    'публичные/эйрдроп': (e) => (e.mix.pub || 0) >= 0.5,
    'стенд': (e, X) => X.grp !== 'bn',
    'bn': (e, X) => X.grp === 'bn',
    'до 2024-07': (e) => e.t < T('2024-07-01'),
    'с 2024-07': (e) => e.t >= T('2024-07-01'),
  };
  console.log(`\n=== ${process.env.KIND === 'lin' ? 'начало линейного выпуска (за 30 дн)' : 'клифф'} ≥ ${thr}% разлоченного; окна ${W.map((w) => `[${w}]`).join(' ')} (лог к BTC, %; p — перестановки, ${R})`);
  for (const [nm, fl] of Object.entries(sets)) {
    const evs = events(thr, fl); if (evs.length < 5) { console.log(nm.padEnd(20), 'мало событий', evs.length); continue; }
    const row = W.map((w) => { const s = stat(evs, w); return f(s.m); }).join(' ');
    const pp = nm === 'все' || nm.startsWith('команда') || nm === 'стенд' || nm === 'bn' ? ' | p[-30,0] ' + (() => { const q = perm(evs, [-30, 0], R); return `${q.p.toFixed(3)} (база ${f(q.base)})`; })() + ' p[0,30] ' + (() => { const q = perm(evs, [0, 30], R); return `${q.p.toFixed(3)} (база ${f(q.base)})`; })() : '';
    console.log(`${nm.padEnd(20)} соб ${String(evs.length).padStart(4)} мон ${String(new Set(evs.map((e) => e.name)).size).padStart(3)} | ${row}${pp}`);
  }
  // без каждой монеты: [−30,0] и [0,30] (все, клифф ≥ thr)
  const evs = events(thr), nms = [...new Set(evs.map((e) => e.name))];
  const lo = nms.map((nm) => { const ee = evs.filter((e) => e.name !== nm); return [nm, stat(ee, [-30, 0]).m, stat(ee, [0, 30]).m]; });
  const mn = (k) => lo.reduce((a, b) => (b[k] < a[k] ? b : a)), mx = (k) => lo.reduce((a, b) => (b[k] > a[k] ? b : a));
  console.log(`без одной монеты: [-30,0] ${f(mn(1)[1])} (без ${mn(1)[0]}) … ${f(mx(1)[1])} (без ${mx(1)[0]}); [0,30] ${f(mn(2)[2])} (без ${mn(2)[0]}) … ${f(mx(2)[2])} (без ${mx(2)[0]})`);
  // крупнейшие вклады по монетам [-30,0]
  const s = stat(evs, [-30, 0]); console.log('по монетам [-30,0]:', s.cm.sort((a, b) => a[1] - b[1]).map(([k, v]) => `${k} ${f(v)}`).join(', '));
}
