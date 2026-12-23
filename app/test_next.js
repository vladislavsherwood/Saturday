/* Сверка web/next.js (потолок 20% и три лесенки combo8 для приложения) с исследовательским движком c34_lib.run на монетах пользователя, вся история.
   Движок не меняется: его текст загружается с двумя вставками — «что сделал бы модуль приложения в этот же момент». node test_next.js → код 1 при расхождении. */
const fs = require('fs'), path = require('path'), Module = require('module'), N = require('./web/next.js');
const f = path.join(__dirname, 'c34_lib.js'); let s = fs.readFileSync(f, 'utf8');
const put = (a, b) => { if (s.split(a).length !== 2) throw new Error('не нашёл место: ' + a.slice(0, 60)); s = s.replace(a, () => b); };
put("if (cap && !(cap.win && t >= cap.win[0] && t <= cap.win[1])) {", "const T0 = global.T.capBefore({ coins, st, hv, live, t, cap });\n    if (cap && !(cap.win && t >= cap.win[0] && t <= cap.win[1])) {");
put("if (tax && (yr(t + 1) !== yr(t)", "global.T.capAfter(T0, { st });\n    if (tax && (yr(t + 1) !== yr(t)");
put("if (j >= 0 && X.ind.age[j] > 60) for", "const T1 = global.T.wkBefore({ me: this, X, R, i, j, cash, units, owed });\n    if (j >= 0 && X.ind.age[j] > 60) for");
put("if (F & 4) owed = 0;\n    this.cash", "global.T.wkAfter(T1, { me: this, cash, units });\n    if (F & 4) owed = 0;\n    this.cash");
const R = { capDays: 0, capAct: 0, trims: 0, capErr: 0, wkDays: 0, fills: 0, wkErr: 0 }, one = (a, b) => Math.abs(a - b) / Math.max(1, Math.abs(a), Math.abs(b));
global.T = {
  capBefore({ coins, st, hv, live, t, cap }) {
    if (!cap) return null; const L = []; st.forEach((x, k) => { if (x && (live[k] || hv[k] + x.cash > 0)) L.push({ s: k, w: x.w, ok: !!live[k], hold: hv[k], cash: x.cash, debt: 0, buy: x.bc, own: x.bc, trim: t % 7 === 0 }); });
    if (L.some((x) => !x.ok)) { R.skip = (R.skip || 0) + 1; return null; }   // ряд монеты кончился раньше остальных — таких дней в приложении нет
    const o = N.cap(L, { share: 0.2 }), e = L.map((x, k) => { const r = o.rows[k]; return { k: x.s, hold: x.hold - r.cancel - r.sell + r.extra, cash: x.cash + r.cancel_own + r.sell - r.repaid }; });
    o.rows.forEach((r) => { for (const q in r.from) e.find((y) => y.k === +q).cash -= r.from[q]; if (r.cancel || r.sell || r.extra) R.capAct++; if (r.sell) R.trims++; });
    R.capDays++; return e; },
  capAfter(e, { st }) { if (e) for (const x of e) R.capErr = Math.max(R.capErr, one(x.hold, st[x.k].units * st[x.k].p), one(x.cash, st[x.k].cash)); },
  wkBefore({ me, X, R: D, i, j, cash, units, owed }) {
    me.end = me.end || new Map(); if (j < 0) return null; const M = D.P.mul, h = D.P.th, lv = (q) => [[h.wk1, M.w1 * q], [h.wk2, M.w2 * q], [h.wk3, M.w3 * q]]; me.fl = me.fl || [];
    const o = N.ladders({ L: [{ ph: 0, lv: lv(1) }, { ph: 1, lv: lv(M.wx) }, { ph: 2, lv: lv(M.wx) }], every: 3, age: 0, t: X.t.slice(Math.max(0, j - 5), j + 1), c: X.c.slice(Math.max(0, j - 5), j + 1), l: X.t.slice(Math.max(0, j - 5), j + 1).map(() => 1e18),   // движок проверяет уровень только по минимуму текущего дня
      price: X.c[i], todayLow: X.l[i], cash, own: 0, owed, baseAt: (d) => me.end.get(d) || 0, fills: me.fl, minFor: () => 0, keep: [] });
    let c2 = cash, u2 = units; if (X.ind.age[j] > 60 && o) for (const w of o) for (const L of w.levels) if (L.buy > 0) { c2 -= L.buy; u2 += (L.buy * me.W) / L.price; me.fl.push({ day: X.t[i], price: L.price, amount: L.buy, tag: [L.key] }); R.fills++; }
    if (me.fl.length > 12) me.fl.splice(0, me.fl.length - 12); R.wkDays++; return { c2, u2, d: X.t[i] }; },
  wkAfter(e, { me, cash, units }) { me.end.set(me.X.t[me.i], cash); if (e) { const x = Math.max(one(e.c2, cash), one(e.u2, units)); if (x > 1e-6) (R.bad = R.bad || []).push([me.X.name, me.i, me.X.t[me.i], x, e.c2, cash]); R.wkErr = Math.max(R.wkErr, x); } },
};
const m = new Module(f, module); m.filename = f; m.paths = Module._nodeModulePaths(__dirname); m._compile(s, f); const L = m.exports;
for (const d of ['2020-01-01', '2022-01-01', '2024-06-01', '2026-06-01']) L.run(L.USER, { t0: L.T(d), lag: 0, fee: 0, cap: L.CAP()() });
console.log(`потолок: дней ${R.capDays}, действий ${R.capAct}, подрезок ${R.trims}, пропущено дней ${R.skip || 0}, наибольшее расхождение ${R.capErr.toExponential(1)}`);
console.log(`лесенки: монето-дней ${R.wkDays}, срабатываний ${R.fills}, наибольшее расхождение ${R.wkErr.toExponential(1)}`);
if (R.bad) console.log('лесенки, расходятся:', R.bad.length, JSON.stringify(R.bad.slice(0, 5)));
process.exit(R.capErr < 1e-6 && R.wkErr < 1e-6 && R.trims > 0 && R.fills > 0 ? 0 : 1);
