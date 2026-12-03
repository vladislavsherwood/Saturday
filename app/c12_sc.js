/* c12: «фитиль-скальп» (pol.sc) для движков c12_px / c12_port.
   pol.sc = { lv: [[k, f], …], mode: 'all' | 'win', tt, sh, age, fee, off(X, i), ref(X, j), px(X, i) }:
   лимитные заявки ниже закрытия дня решения j (вчера; при сдвиге 1 — позавчера) на долю f резерва на начало дня без долга отложенной паники (не больше текущего);
   исполняются ВНУТРИ дня РАНЬШЕ лесенок (уровень мельче — цена проходит его первой), купленное продаётся по закрытию того же дня (mode 'all')
   или только если закрытие выше лимита (mode 'win'; иначе остаётся в позиции). tt — пробой лимита (минимум ≤ лимит × (1 − tt)); sh — сдвиг всех уровней (+ глубже);
   px(X, i) — своя цена минимума/закрытия: { l, c, r } (r — закрытие дня j) или null — как в данных стенда (для сверки ценами биржи). */
const FEE = 0.001;
// покупка: возвращает { cash, lots: [[units, lim]] } — вызывается после сделки правила, до лесенок
function scBuy(sc, X, i, j, cash, before, owed) {
  if (j < 0 || X.ind.age[j] < (sc.age || 60) || (sc.off && sc.off(X, i))) return null;
  let lo = X.l[i], ref = sc.ref ? sc.ref(X, j) : X.c[j];
  if (sc.px) { const q = sc.px(X, i, j); if (!q) return null; lo = q.l; ref = q.r; }
  const tt = sc.tt || 0, sh = sc.sh || 0, fee = sc.fee != null ? sc.fee : FEE, base = Math.max(0, Math.min(cash, before) - owed); let av = base; const lots = [];
  for (const [k0, f] of sc.lv) { const k = k0 + sh, lim = ref * (1 - k); if (!(lo <= lim * (1 - tt))) continue; const amt = Math.min(f * base, av); if (!(amt > 0)) continue;
    av -= amt; cash -= amt; lots.push([(amt * (1 - fee)) / lim, lim, amt, k0]); }
  return lots.length ? { cash, lots } : null;
}
// очередь: заявки скальпа дня в Q ([лимит, исполнить]); размер — доля f резерва на начало дня без долга паники, не больше текущего резерва без долга
function scQueue(sc, X, i, j, Q, before, st, getC, setC) {
  if (j < 0 || X.ind.age[j] < (sc.age || 60) || (sc.off && sc.off(X, i))) return { lots: [] };
  let lo = X.l[i], ref = sc.ref ? sc.ref(X, j) : X.c[j];
  if (sc.px) { const q = sc.px(X, i, j); if (!q) return { lots: [] }; lo = q.l; ref = q.r; }
  const tt = sc.tt || 0, sh = sc.sh || 0, fee = sc.fee != null ? sc.fee : FEE, base = Math.max(0, before - st.owed), S = { lots: [] };
  for (const [k0, f] of sc.lv) { const k = k0 + sh, lim = ref * (1 - k); if (!(lo <= lim * (1 - tt))) continue;
    Q.push([lim, () => { const cash = getC(), amt = Math.min(f * base, Math.max(0, cash - st.owed)); if (!(amt > 0)) return; setC(cash - amt); S.lots.push([(amt * (1 - fee)) / lim, lim, amt, k0]); }]); }
  return S;
}
// продажа по закрытию: возвращает { cash, units } (добавки), pnl
function scSell(sc, X, i, j, S) {
  const fee = sc.fee != null ? sc.fee : FEE; let cl = X.c[i]; if (sc.px) { const q = sc.px(X, i, j); if (q) cl = q.c; }
  let dc = 0, du = 0, pnl = 0;
  for (const [u, lim, amt, k] of S.lots) { if (sc.mode === 'win' && !(cl > lim)) { du += u; continue; } const v = u * cl * (1 - fee); dc += v; pnl += v - amt; if (sc.log) sc.log.push([X.name, i, k, amt, lim, cl]); }
  return { dc, du, pnl };
}
// политика: основа + скальп
const scalp = (base, lv, o = {}) => ({ ...base, sc: { lv, ...o } });
module.exports = { scBuy, scQueue, scSell, scalp, FEE };
