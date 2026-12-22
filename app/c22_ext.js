/* c22: необязательные механизмы движка (общие для c22_px.edge и c22_port.mk — считают одинаково). Без полей pol.bb / pol.fcap / … → null, движок = c11.
   Всё по прошлым данным: решение по дню j (вчера при сдвиге 0), исполнение по закрытию дня i.

   pol.bb — «выкуп после страха»: выручка продаж семей fam (по умолчанию страх) копится в «пул выкупа» ($ и проданные монеты → средняя цена продажи).
     Когда страх кончился (G дней без продаж этих семей, в день решения правило — не продажа) и вчерашнее закрытие ≤ средняя цена продажи × (1 − d),
     докупить f × пул (не больше резерва без долга отложенной паники) по закрытию дня; пул обнуляется. Пул живёт maxd дней от последней продажи (потом обнуляется).
     { fam: ['fear'], G: 7, d: 0.1, f: 1, maxd: 120, cond(X, j) → разрешено ли сегодня (необязательно) }
   pol.fcap — «потолок продаж эпизода»: в эпизоде продаж семей fam (разрывы ≤ G дней) продано не больше cap доли монет начала эпизода. { fam: ['fear'], G: 10, cap: 0.6 } */
function mkExt(X, pol) {
  if (!pol || !(pol.bb || pol.fcap)) return null;
  const c = X.c, bb = pol.bb, fc = pol.fcap;
  const famOf = (r) => (r && r.f) || '';
  const S = { bbA: 0, bbU: 0, bbLast: -1e9, fcU0: 0, fcSold: 0, fcLast: -1e9 };
  const inF = (arr, r) => (arr || ['fear']).includes(famOf(r));
  return {
    // доля продажи правила (a < 0) с учётом потолка эпизода
    sellA(i, j, r, a, units) {
      if (!fc || !inF(fc.fam, r) || !(units > 0)) return a;
      if (i - S.fcLast > (fc.G || 10)) { S.fcU0 = units; S.fcSold = 0; }
      S.fcLast = i;
      const room = Math.max(0, fc.cap * S.fcU0 - S.fcSold), want = -a * units, u = Math.min(want, room);
      S.fcSold += u; return -u / units;
    },
    sold(i, j, r, amt, du) { if (bb && inF(bb.fam, r) && amt > 0) { S.bbA += amt; S.bbU += du; S.bbLast = i; } },
    // конец дня: { spend, units } — докупка выкупа (или null)
    day(i, j, a, p, cash, owed) {
      if (!bb || !(S.bbA > 0) || j < 0) return null;
      if (i - S.bbLast > (bb.maxd || 120)) { S.bbA = 0; S.bbU = 0; return null; }
      if (i - S.bbLast < (bb.G || 7) || a < 0) return null;
      if (bb.cond && !bb.cond(X, j)) return null;
      const avg = S.bbA / S.bbU; if (!(c[j] <= avg * (1 - (bb.d || 0)))) return null;
      const avail = Math.max(0, cash - (bb.owed === false ? 0 : owed)), amt = Math.min(avail, (bb.f == null ? 1 : bb.f) * S.bbA);
      S.bbA = 0; S.bbU = 0;
      if (!(amt > 0)) return null;
      return { spend: amt, units: (amt * (1 - 0.001)) / p };
    },
  };
}
module.exports = { mkExt };
