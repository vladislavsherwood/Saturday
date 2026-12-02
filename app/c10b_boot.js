/* c10b, круги 6–8: синтетические истории — блочный бутстрэп рыночных фаз по календарю BTC (research/c10b_journal.md).
   План истории — последовательность блоков календаря [t0, t0 + len) (len 30…180 дн, начало — случайный день реальной истории), одна и та же для всех монет и всех рыночных индикаторов
   (синхронно). Синтетическая монета: дни монеты, попавшие в блоки, подряд; закрытие — цепочка реальных дневных доходностей c[m]/c[m − 1] (на стыке блоков — доходность первого дня блока),
   минимум / максимум — в той же пропорции к закрытию, что в реальный день; все индикаторы (рынок, монета, эпизоды паники, возраст) — значения реального дня m (состояние рынка
   и следующая за ним доходность сохраняются внутри блока, перемешивается только порядок фаз — путь резерва и позиции). Календарь t — общий синтетический (позиция дня в плане от начала первого блока; у всех монет один, ячейка «раз в 3 дня» ловушки не ломается).
   Проверка: план из одного блока на всю историю даёт исходную монету (c10b_r6.js).
   Использование: const BT = require('./c10b_boot.js'); const plan = BT.plan(seed, t0, t1, len); const Y = BT.synth(X, plan, inds); */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// план: блоки до общей длины total дней; начало блока — равномерно по [t0, t1 − len]
function plan(seed, t0, t1, total, lmin = 30, lmax = 180) {
  const r = rng(seed), out = []; let s = 0;
  while (s < total) { const len = Math.min(total - s, lmin + Math.floor(r() * (lmax - lmin + 1))); const a = t0 + Math.floor(r() * Math.max(1, t1 - t0 - len + 1)); out.push([a, len]); s += len; }
  return out;
}
// индикаторы, которые нужны движку и спискам правил
function needInds(lists, extra = []) { const s = new Set(['t', 'age', 'usdt', 'upk10', 'pday', 'pend', 'usdt7', 'epn', 'othd', ...extra]); for (const S of lists) for (const r of S.rules) for (const c of r.conds) s.add(c.ind); return [...s]; }
function synth(X, P, inds, T0 = 0) {
  const n0 = X.n, t = X.t, base = t[0]; let cons = true; for (let i = 0; i < n0; i++) if (t[i] - base !== i) { cons = false; break; }
  const idxOf = cons ? (tt) => { const i = tt - base; return i >= 0 && i < n0 ? i : -1; } : (() => { const m = new Map(); for (let i = 0; i < n0; i++) m.set(t[i], i); return (tt) => (m.has(tt) ? m.get(tt) : -1); })();
  const M = [], GT = []; let G = 0; const TG = T0 || P[0][0];
  for (const [a, len] of P) { for (let d = 0; d < len; d++) { const i = idxOf(a + d); if (i >= 0) { M.push(i); GT.push(TG + G + d); } } G += len; }
  const n = M.length; if (n < 2) return null;
  const c = new Float64Array(n), l = new Float64Array(n), h = new Float64Array(n), tt = new Float64Array(n);
  for (let k = 0; k < n; k++) { const m = M[k]; c[k] = k === 0 ? X.c[m] : c[k - 1] * (m > 0 ? X.c[m] / X.c[m - 1] : 1); const f = c[k] / X.c[m]; l[k] = X.l[m] * f; h[k] = X.h[m] * f; tt[k] = GT[k]; }
  const ind = {};
  for (const nm of inds) { const a = X.ind[nm]; if (!a) continue; if (nm === 't') { ind.t = tt; continue; } const o = new Float64Array(n); for (let k = 0; k < n; k++) o[k] = a[M[k]]; ind[nm] = o; }
  return { name: X.name, seg: X.seg, grp: X.grp, n, c, l, h, t: tt, ind, M };
}
module.exports = { rng, plan, synth, needInds };
