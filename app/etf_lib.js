/* etf: улучшают ли стратегию потоки в спотовые BTC ETF США (research/etf_journal.md).
   Стенд — c8_lib.js (c7_lib → op_lib → au_lib → r4_lib / panicx_sim). Основа сравнения — черновик combo8 = c8-best списком правил (found/combo8-draft.json, 169):
   P.setBaseline(список, polW). Новые идеи — в форме «23 правила + множитель»: K.pol(UX + добавка), UX — правило «У» (покупки ×1,5 при c8_nbuy ≥ 3, не мемы).
   Проверка равенства форм — eqCheck() (список 169 против мини + множитель).
   Потоки ETF — cache/etf_flows.json (python3 etf_data.py; TFTC, CC BY 4.0, данные SoSoValue), только BTC: истории ETH ETF бесплатно нет.
   ВРЕМЯ: поток торгового дня D публикуется после закрытия США — для решения он известен с D + s (s = 1 по умолчанию, проверка s = 2).
     Индикатор на календарный день t построен по потокам дат ≤ t − s. Стенд решает по вчерашнему дню (ind[i − 1 − lag]), то есть сделка дня i видит потоки ≤ i − 1 − s.
   Индикаторы (рынок, одинаковы для всех монет; до 2024-01 и в первые N торговых дней — NaN → условие ложно):
     ef_s5 / ef_s10 / ef_s20 — сумма нетто-потоков за 5/10/20 торговых дней, млрд $;
     ef_p5 / ef_p10 / ef_p20 — то же в BTC к оценке BTC в ETF (H0 + Σ поток/цена; H0 подогнан к totalNetAssets с 2025-05), %;
     ef_m5 / ef_m10 / ef_m20 — то же в BTC к предложению BTC (≈ 19,6–19,9 млн), б. п. (0,01%);
     ef_z5 / ef_z10 — z-оценка суммы 5/10 дн к её средней и ст. откл. за 60 торговых дней;
     ef_run — серия: число подряд торговых дней одного знака (> 0 — притоки, < 0 — оттоки); ef_flip — 1, если вчера знак сменился после серии ≥ 5 дней другого знака (+1 — на приток, −1 — на отток);
     ef_ib10 / ef_gb10 — IBIT / GBTC (+ мини Grayscale «BTC») за 10 дн, млрд $; ef_ex10 — все кроме GBTC и мини (без «выхода из траста»), млрд $;
     ef_s60m — средний дневной поток за 60 дн, млрд $ (фон).
   Контроль «перемешанные во времени потоки»: setFlows({ s, rot }) — ряд признаков сдвинут по кругу на rot торговых дней (60–300 календарных ≈ 43–214 торговых).
   Логи — scratchpad/etf/. Использование: const E = require('./etf_lib.js'); E.run('имя', E.pol(extra)). */
const fs = require('fs');
const K = require('./c8_lib.js');
const { C, L, P, T } = K;
const LOG = '/tmp/claude-0/-home-user-Saturday/15711ac5-c34f-5060-9e22-6f2cb5b0f75f/scratchpad/etf/';
function tee(name) { fs.mkdirSync(LOG, { recursive: true }); const f = LOG + name + '.txt'; fs.writeFileSync(f, ''); const o = console.log; console.log = (...a) => { const s = a.join(' '); o(s); fs.appendFileSync(f, s + '\n'); }; }

// ---------- основа: черновик combo8 (c8-best) ----------
const C8 = { ...L.clone(), rules: require('./found/combo8-draft.json').rules.map(({ act, conds }) => ({ act, conds: conds.map((x) => ({ ...x })) })) };
const UX = (ctx, f, a) => (f === 'buy' && a > 1 && ctx.X.ind.c8_nbuy[ctx.j] > 2.5 && ctx.X.ind.meme[ctx.j] < 0.5 ? K.buy(a, 1.5) : a);
const pol = (extra, o = {}, over = {}) => K.pol(extra ? (ctx, f, a) => extra(ctx, f, UX(ctx, f, a)) : UX, o, over);
const POLU = pol(null);
P.setBaseline(C8, C.polW);
function eqCheck(groups = ['sel', 'ex', 'rnd', 'n100', 'mine']) {
  let mx = 0; for (const g of groups) for (const X of L.G[g]) for (const lag of [0, 1]) { const a = P.edge(X, C8, lag, 'full', false, C.polW).e, b = P.edge(X, C.mini, lag, 'full', false, POLU).e; mx = Math.max(mx, Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100))); }
  return mx;
}

// ---------- потоки ETF ----------
const RAW = JSON.parse(fs.readFileSync(__dirname + '/cache/etf_flows.json', 'utf8'));
const ROWS = RAW.btc.filter((d) => isFinite(d.netFlowUsd) && d.btcCloseUsd > 0);
const NR = ROWS.length, RT = ROWS.map((d) => T(d.date));
const f$ = ROWS.map((d) => d.netFlowUsd / 1e9), px = ROWS.map((d) => d.btcCloseUsd), fb = ROWS.map((d, i) => d.netFlowUsd / px[i]);
const pe = (d, ks) => (d.perEtfUsd ? ks.reduce((s, k) => s + (d.perEtfUsd[k] || 0), 0) / 1e9 : NaN);
const fIB = ROWS.map((d) => pe(d, ['IBIT'])), fGB = ROWS.map((d) => pe(d, ['GBTC', 'BTC'])), fEX = ROWS.map((d, i) => (d.perEtfUsd ? f$[i] - fGB[i] : NaN));
// BTC в ETF: H0 + накопленный поток в BTC; H0 — медиана (TNA / цена − Σ) по дням с totalNetAssetsUsd
const cumB = []; fb.reduce((s, x, i) => (cumB[i] = s + x), 0);
const H0 = (() => { const v = ROWS.map((d, i) => (d.totalNetAssetsUsd > 0 ? d.totalNetAssetsUsd / px[i] - cumB[i] : NaN)).filter(isFinite).sort((a, b) => a - b); return v.length ? v[v.length >> 1] : 619000; })();
const HB = cumB.map((x) => H0 + x);
const SUP = (t) => 19.6e6 + ((t - T('2024-01-11')) / 365) * 0.16e6; // предложение BTC (≈ 164 тыс./год после халвинга 2024-04), для нормировки
const rsum = (a, w, i) => { if (i < w - 1) return NaN; let s = 0; for (let k = i - w + 1; k <= i; k++) { if (!isFinite(a[k])) return NaN; s += a[k]; } return s; };
// признаки по строкам (торговым дням)
function rowFeats() {
  const F = {};
  for (const w of [5, 10, 20]) {
    F['ef_s' + w] = f$.map((_, i) => rsum(f$, w, i));
    F['ef_p' + w] = fb.map((_, i) => (rsum(fb, w, i) / HB[i]) * 100);
    F['ef_m' + w] = fb.map((_, i) => (rsum(fb, w, i) / SUP(RT[i])) * 1e4);
  }
  for (const w of [5, 10]) { const s = F['ef_s' + w]; F['ef_z' + w] = s.map((x, i) => { if (i < w + 59) return NaN; let a = 0, b = 0; for (let k = i - 59; k <= i; k++) { a += s[k]; b += s[k] * s[k]; } const m = a / 60, sd = Math.sqrt(Math.max(1e-12, b / 60 - m * m)); return (x - m) / sd; }); }
  const run = new Array(NR).fill(0); for (let i = 0; i < NR; i++) { const sg = Math.sign(f$[i]); run[i] = sg === 0 ? 0 : i && Math.sign(run[i - 1]) === sg ? run[i - 1] + sg : sg; }
  F.ef_run = run;
  F.ef_flip = run.map((x, i) => (i && Math.abs(x) === 1 && Math.abs(run[i - 1]) >= 5 && Math.sign(run[i - 1]) !== Math.sign(x) ? x : 0));
  F.ef_ib10 = fIB.map((_, i) => rsum(fIB, 10, i)); F.ef_gb10 = fGB.map((_, i) => rsum(fGB, 10, i)); F.ef_ex10 = fEX.map((_, i) => rsum(fEX, 10, i));
  F.ef_s60m = f$.map((_, i) => rsum(f$, 60, i) / 60);
  return F;
}
const RF = rowFeats();
const NAMES = Object.keys(RF);
// календарь: значение на день t — признак последней строки с датой ≤ t − s; rot — круговой сдвиг ряда признаков на rot строк (контроль)
const T0 = T('2013-01-01'), NT = T('2027-01-01') - T0;
const CAL = {};
let CUR = { s: 1, rot: 0 };
function build(s = 1, rot = 0) {
  const out = {};
  for (const k of NAMES) {
    const src = RF[k], v = rot ? src.map((_, i) => src[(((i - rot) % NR) + NR) % NR]) : src;
    const a = new Float64Array(NT).fill(NaN); let r = -1;
    for (let i = 0; i < NT; i++) { const t = T0 + i; while (r + 1 < NR && RT[r + 1] <= t - s) r++; if (r >= 0 && t - s - RT[r] <= 7) a[i] = v[r]; }
    out[k] = a;
  }
  return out;
}
const at = (a, t) => { const i = t - T0; return i >= 0 && i < NT ? a[i] : NaN; };
function regX(X) { for (const k of NAMES) X.ind[k] = Float64Array.from(X.ind.t, (t) => at(CAL[k], t)); }
function setFlows({ s = 1, rot = 0 } = {}) {
  Object.assign(CAL, build(s, rot)); CUR = { s, rot };
  for (const k of NAMES) L.addInd(k, (X) => Float64Array.from(X.ind.t, (t) => at(CAL[k], t)));
  for (const X of EXTRA) regX(X);
}
const EXTRA = []; // монеты вне групп (LIT)
setFlows({ s: 1, rot: 0 });
const fAt = (k, d) => at(CAL[k], T(d));

// ---------- отчёт ----------
const run = (nm, p, o = {}) => C.run(nm, o.S || C.mini, p, o);
// окна эпизодов ETF-эры (добавка выключена внутри: ind.c7_out = 0)
const EPS = { '2024-08': ['2024-07-20', '2024-09-15'], '2025-03/04': ['2025-02-15', '2025-04-30'], '2025-10…12': ['2025-10-01', '2025-12-31'], '2026': ['2026-01-01', '2026-12-31'] };
const out = (ctx) => ctx.X.ind.c7_out[ctx.j] > 0.5;
// запись дней, когда добавка изменила долю (по монетам групп): rec(extra) → { extra, days:Set(t), n }
function rec(extra) { const days = new Map(); const ex = (ctx, f, a) => { const b = extra(ctx, f, a); if ((b !== a || f === 'etf') && ['sel', 'ex', 'rnd'].includes(ctx.X._g)) { const t = ctx.X.ind.t[ctx.j]; days.set(t, (days.get(t) || 0) + 1); } return b; }; return { extra: ex, days }; }
for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) for (const X of L.G[g]) if (!X._g) X._g = g;
// независимые эпизоды: серии дней срабатывания, разделённые ≥ gap дней
function episodes(days, gap = 60) { const ts = [...days.keys()].sort((a, b) => a - b); const E = []; for (const t of ts) { const e = E[E.length - 1]; if (e && t - e.b < gap) { e.b = t; e.n += days.get(t); e.d++; } else E.push({ a: t, b: t, n: days.get(t), d: 1 }); } return E.map((e) => ({ from: L.day(e.a), to: L.day(e.b), days: e.d, trades: e.n })); }
const sell = K.sell, buy = K.buy;
const SF = ['fear', 'fund', 'qt', 'top', 'pump', 'alt', 'euph'];
const short = (r) => r.s.replace(/\s+\|\s+пол/, ' | пол');
module.exports = { K, C, L, P, T, LOG, tee, C8, UX, pol, POLU, eqCheck, ROWS, RT, RF, NAMES, CAL, build, setFlows, fAt, at, run, EPS, out, rec, episodes, sell, buy, SF, H0, HB, EXTRA, regX, cur: () => CUR, short };

// ---------- прогон варианта: строка отчёта + эпизоды срабатывания (дни, когда добавка изменила долю у монет отбора/экзамена/50 случ.) ----------
function V(nm, extra, o = {}) {
  const R = rec(extra), r = run(nm, pol(R.extra), { quiet: true, ...o });
  const ep = episodes(R.days), big = ep.filter((e) => e.trades >= 20);
  r.ep = ep; r.days = R.days;
  console.log(r.s + ` | эп ${big.length}/${ep.length}: ${big.map((e) => `${e.from.slice(2, 7)}…${e.to.slice(2, 7)}`).join(' ')}`);
  return r;
}
// множитель семьи при условии на день (I — индикаторы монеты, j — день решения); m = 0 → «копить» (продажа → 0)
const famM = (fams, test, m) => (ctx, f, a) => {
  if (!fams.includes(f) || !test(ctx.X.ind, ctx.j) || !out(ctx)) return a;
  if (a < 0) return m === 0 ? 1e-6 : sell(a, m);
  if (a > 1) return buy(a, m);
  return a;
};
// отдельное правило семьи 'etf' (act > 1 — покупка из резерва, < 0 — продажа): вставить в мини на место pos ('end' — последним, 0 — первым)
const withRule = (conds, act, pos = 'end') => { const Q = L.clone(C.mini); Q.rules = C.mini.rules.map((r) => JSON.parse(JSON.stringify(r))); const r = { act, conds, f: 'etf' }; Q.rules.splice(pos === 'end' ? Q.rules.length : pos, 0, r); return Q; };
const ID = (ctx, f, a) => a;
Object.assign(module.exports, { V, famM, withRule, ID });
