/* combo8: три лесенки фитиля и потолок 20% на монету. Чистый счёт без страницы и хранилища: одни и те же функции работают в приложении
   и в сверке с исследовательским движком (test_next.js). Правила: found/combo8-draft.json (wick, wick_extra), found/combo9-draft.json (overlays.cap; берётся только потолок). */
(function (root) {
  const EPS = 1e-9;
  /* Три лесенки. Опора лесенки фазы ph — закрытие последнего закрытого дня d, у которого (d + ph) % every = 0; заявка — доля резерва на конец дня опоры.
     o: { L: [{ ph, lv: [[глубина, доля]] }], every, age, t, c, l — дни монеты; price; todayLow; cash — резерв сейчас; own — сколько из него занято сделкой дня;
          owed — $ отложенной паники; baseAt(день) → резерв на конец дня; fills: [{ day, price, amount, tag }] — покупки; minFor(цена) → минимум заявки;
          keep — глубины основной лесенки, под которые деньги заняты заранее ([] — как в движке) }
     → [{ ph, ref, ref_t, drop, drop_low, levels: [{ key, pct, price, amount, hit, done, merged, buy }] }] */
  function ladders(o) {
    const last = o.t.length - 1; if (last <= o.age) return null;
    const out = [], ev = Math.max(1, o.every), pool = new Map();
    for (const { ph, lv } of o.L) {
      const ri = Math.max(0, last - (((o.t[last] + ph) % ev) + ev) % ev), ref = o.c[ri], ref_t = o.t[ri], base = Math.max(0, o.baseAt(ref_t));
      let low = o.price > 0 ? o.price : Infinity, lowT = o.t[last] + 1;
      for (let q = ri + 1; q <= last; q++) { const v = o.l && o.l[q] > 0 ? o.l[q] : o.c[q]; if (v > 0 && v < low) { low = v; lowT = o.t[q]; } }
      if (o.todayLow > 0 && o.todayLow < low) { low = o.todayLow; lowT = o.t[last] + 1; }
      let carry = 0; const levels = [];
      for (const [k, f] of lv) {
        const px = ref * (1 - k), key = `${ph}:${Math.round(k * 100)}:${ref_t}`, L = { key, k, pct: Math.round(k * 100), price: px, size: 0, amount: 0, buy: 0, hit: low <= px, hit_t: low <= px ? lowT : null, now: o.price <= px, done: false };
        carry += f * base; levels.push(L);
        if (o.fills.some((r) => r.tag && r.tag.includes(key))) { L.done = true; carry = 0; continue; }
        if (carry < o.minFor(px)) { L.merged = true; continue; }   // меньше минимума биржи — прибавляем к следующему, более глубокому
        L.size = carry; carry = 0;
      }
      out.push({ ph, ref, ref_t, every: ev, base, low: isFinite(low) ? low : null, low_t: lowT, drop: Math.max(0, 1 - o.price / ref), drop_low: isFinite(low) ? Math.max(0, 1 - low / ref) : 0, levels });
    }
    // покупки, записанные вручную (без отметки уровня): закрывают достигнутые уровни по порядку лесенок, пока хватает суммы
    for (const w of out) for (const L of w.levels) { if (L.done || !L.size || !L.hit) continue;
      for (const r of o.fills) { if (r.tag || r.day <= w.ref_t || !(r.price <= L.price * 1.005)) continue; const have = pool.has(r) ? pool.get(r) : r.amount; if (have >= 0.5 * L.size) { pool.set(r, Math.max(0, have - L.size)); L.done = true; L.size = 0; break; } } }
    // деньги: сначала основная лесенка, потом фазы 1 и 2 из остатка без долга паники и без денег под неисполненные глубокие уровни основной
    let cash = Math.max(0, o.cash - (o.own || 0)), held = 0;
    for (const w of out) for (const L of w.levels) {
      if (!L.size) continue;
      const free = w.ph ? Math.max(0, cash - Math.max(0, o.owed || 0) - held) : cash;
      L.amount = Math.min(L.size, free); if (L.hit) { L.buy = L.amount; cash -= L.amount; } else if (!w.ph && (o.keep || []).includes(L.pct)) held += L.amount;
    }
    return out;
  }
  /* Потолок. Состояние — ПОСЛЕ взноса, сделки дня и фитиля, по одним ценам.
     coins: [{ s, w — взнос в день, ok — цена есть и свежая, hold — $ в монете, cash — свободный резерв, debt — заём, buy — $ сегодняшней покупки (ещё можно отменить), own — свои деньги в ней,
               pend — $ выручки прошлой подрезки, которые ещё не переложены, pendCx — то же для отменённых тогда покупок, trim — можно подрезать, got — сегодня уже докупали из потолка, maxIn, step — шаг продажи $, minSell, minBuy }]
     → { V, skip, rows: [{ s, limit, share, over, cancel, cancel_own, sell, repaid, extra, from: { монета: $ }, cx: { монета: $ — часть из отменённых покупок } }] } */
  function cap(coins, C) {
    const bad = coins.filter((c) => !c.ok).length, live = coins.filter((c) => c.ok), W = live.reduce((x, c) => x + c.w, 0), V = coins.reduce((x, c) => x + c.hold + c.cash, 0);
    const rows = coins.map((c) => ({ s: c.s, limit: c.ok && W > 0 ? Math.max(C.share, c.w / W) : null, share: V > 0 ? c.hold / V : 0, over: 0, cancel: 0, cancel_own: 0, sell: 0, repaid: 0, extra: 0, from: {}, cx: {} }));
    if (bad > 2 || !(V > 0)) return { V, skip: bad > 2 ? "нет свежих цен у " + bad + " монет" : null, rows };
    const src = []; let pot = 0;
    coins.forEach((c, k) => {
      const R = rows[k]; if (!c.ok) return;
      let E = c.hold - R.limit * V, own = Math.max(0, c.pend || 0) + Math.max(0, c.pendCx || 0), cxl = Math.max(0, c.pendCx || 0); R.room = -1;
      if (E <= EPS) R.room = -E;
      else {
        R.over = E; const a = Math.min(E, c.buy || 0);
        if (a > 0) { R.cancel = a; R.cancel_own = (a / c.buy) * c.own; own += R.cancel_own; cxl += R.cancel_own; }
        E -= a; const left = c.hold - a, debt = Math.max(0, c.debt - (R.cancel - R.cancel_own));
        if (E > EPS && c.trim && left > 0) { let y = Math.min(E, left); if (c.step > 0) y = Math.floor(y / c.step + 1e-9) * c.step;
          if (y > 0 && y >= (c.minSell || 0)) { R.sell = y; R.repaid = (y / left) * debt; own += Math.max(0, y - R.repaid); } }
      }
      if (own > EPS) { src.push([c.s, own, cxl]); pot += own; }
    });
    if (pot > EPS) {
      let w = 0; const ok = (c, k) => c.ok && rows[k].room >= 0 && !c.got;
      coins.forEach((c, k) => { if (ok(c, k)) w += c.w; });
      if (w > 0) coins.forEach((c, k) => { if (!ok(c, k)) return;
        const a = Math.min(rows[k].room, (pot * c.w) / w, c.maxIn ?? Infinity); if (!(a > EPS) || a < (c.minBuy || 0)) return;
        rows[k].extra = a; for (const [s, own, cxl] of src) { rows[k].from[s] = (a * own) / pot; if (cxl > 0) rows[k].cx[s] = (a * cxl) / pot; } });
    }
    return { V, skip: null, rows };
  }
  root.DcaNext = { ladders, cap };
  if (typeof module !== "undefined") module.exports = root.DcaNext;
})(typeof window !== "undefined" ? window : globalThis);
