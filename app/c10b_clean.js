/* c10b: чистка данных стенда (research/c10b_journal.md, круги 1–3). Переиспользуемый помощник для всех агентов.
   Дефекты архива монет (X.c — закрытие, X.l — минимум, X.h — максимум, по суткам UTC):
     low   — минимум дня ниже thr × вчерашнее закрытие (сбойный принт; ловушка для фитилей «покупает» по нему). Счёт дней.
     high  — максимум дня выше 2,5 × max(вчерашнее, сегодняшнее закрытие) (сбойный принт вверх; важен для фитильных продаж / выходов по максимуму).
     spike — закрытие ×5 (или ÷5) за день и возврат на следующий день (закрытие «прыгает» между биржами / тонкий рынок).
     stale — самый длинный отрезок одинаковых закрытий (дней): цена «заморожена» (делистинг, нет сделок) или округлена до шага цены.
     bad   — закрытие/минимум/максимум ≤ 0 или не число.
   Монета «сбойная», если low(thr = 0,4) > 3 (как badWick в c9n_pf.js) ИЛИ spike > 2 ИЛИ stale ≥ 60 ИЛИ bad > 0.
   Режимы apply(G, o):
     'drop' (по умолчанию) — убрать сбойные монеты из групп (на месте: те же массивы G[g]), остальным — ничего;
     'clip' — минимумы всех монет обрезать: l = max(l, thr × вчерашнее закрытие) (монеты остаются; см. журнал: это НЕ убирает ложные покупки уровней −25/−40%);
     'clipdrop' — и то и другое; 'none' — вернуть исходные данные.
   Повторный вызов apply сначала восстанавливает исходные данные (можно сравнивать режимы в одном процессе).
   ВАЖНО: после apply — заново выставить основу сравнения (P.setBaseline(...)): кэш основы стенда считан на старых данных.
   Использование (после загрузки стенда, напр. require('./c9n_lib.js')):
     const CL = require('./c10b_clean.js'); const r = CL.apply(L.G, { mode: 'drop' });  // r.excluded = [{ name, grp, why }]
     P.setBaseline(S, pol);   // основа — на чистых данных
   Для портфельного стенда c9n_pf.js: F.U.filter((X) => !CL.isBad(X)) — то же, что F.UC, плюс монеты со скачками закрытий / замороженной ценой. */
const ORIG = new WeakMap(); // X → { l, h } исходные массивы
let GORIG = null; // исходные составы групп
const DEF = { thr: 0.4, lowN: 3, spikeN: 2, staleN: 60, hiK: 2.5 };
function scan(X, o = {}) {
  const p = { ...DEF, ...o }, src = ORIG.get(X) || X, c = X.c, l = src.l, h = src.h, n = X.n;
  let low = 0, low3 = 0, low5 = 0, high = 0, spike = 0, stale = 0, run = 0, bad = 0;
  for (let i = 0; i < n; i++) {
    if (!(c[i] > 0) || !(l[i] > 0) || !(h[i] > 0)) bad++;
    if (i === 0) continue;
    const q = c[i - 1];
    if (l[i] < p.thr * q) low++; if (l[i] < 0.3 * q) low3++; if (l[i] < 0.5 * q) low5++;
    if (h[i] > p.hiK * Math.max(q, c[i])) high++;
    if (i < n - 1 && ((c[i] / q > 5 && c[i + 1] / c[i] < 0.3) || (c[i] / q < 0.2 && c[i + 1] / c[i] > 3.3))) spike++;
    if (c[i] === q) { run++; if (run + 1 > stale) stale = run + 1; } else run = 0;
  }
  return { name: X.name, grp: X.grp, n, low, low3, low5, high, spike, stale, bad };
}
function why(X, o = {}) {
  const p = { ...DEF, ...o }, s = scan(X, p), w = [];
  if (s.low > p.lowN) w.push(`минимум < ${p.thr} × вчерашнее закрытие ${s.low} дн`);
  if (s.spike > p.spikeN) w.push(`скачки закрытия ×5 с возвратом ${s.spike}`);
  if (s.stale >= p.staleN) w.push(`замороженная цена ${s.stale} дн подряд`);
  if (s.bad > 0) w.push(`нулевые/пустые цены ${s.bad}`);
  return w;
}
const isBad = (X, o) => why(X, o).length > 0;
function restore(G) {
  if (GORIG) for (const g in GORIG) { G[g].length = 0; G[g].push(...GORIG[g]); }
  for (const g in G) for (const X of G[g]) { const s = ORIG.get(X); if (s) { X.l = s.l; X.h = s.h; } }
}
function apply(G, o = {}) {
  const p = { ...DEF, mode: 'drop', ...o };
  if (!GORIG) { GORIG = {}; for (const g in G) GORIG[g] = [...G[g]]; }
  restore(G);
  const excluded = [], groups = p.groups || Object.keys(G);
  if (p.mode === 'none') return { G, excluded };
  let clipped = 0;
  if (p.mode === 'clip' || p.mode === 'clipdrop') {
    const seen = new Set();
    for (const g in G) for (const X of G[g]) { if (seen.has(X)) continue; seen.add(X);
      if (!ORIG.has(X)) ORIG.set(X, { l: X.l, h: X.h });
      const l0 = ORIG.get(X).l, l = Float64Array.from(l0); for (let i = 1; i < X.n; i++) { const m = p.thr * X.c[i - 1]; if (l[i] < m) { l[i] = Math.min(m, X.c[i]); clipped++; } } X.l = l; }
  }
  if (p.mode === 'drop' || p.mode === 'clipdrop') {
    for (const g of groups) { const keep = []; for (const X of G[g]) { const w = why(X, p); if (w.length && !(p.keep && p.keep.includes(X.name))) excluded.push({ name: X.name, grp: g, why: w.join('; ') }); else keep.push(X); } G[g].length = 0; G[g].push(...keep); }
  }
  return { G, excluded, clipped };
}
module.exports = { DEF, scan, why, isBad, apply, restore };
