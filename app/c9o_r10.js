/* c9o, круг 10: итоговый кандидат — полная проверка: равенство форм (список = мини + политика), непросмотренные, без эпизодов, эффективность, «ноль» того же масштаба,
   монеты пользователя, правила для маржи, что изменённые правила говорят сейчас. Запуск: node c9o_r10.js [файл.json ключ] (по умолчанию scratchpad/c9o/r9.json P0s).
   Лог scratchpad/c9o/r10.txt, данные r10.json, margin_rules.json */
const fs = require('fs');
const Q = require('./c9o_lib.js');
Q.tee('r10');
const [file, key] = [process.argv[2] || Q.LOG + 'r9.json', process.argv[3] || 'P0s'];
const P = JSON.parse(fs.readFileSync(file, 'utf8'))[key];
const ch = Q.PARAMS.filter((p) => JSON.stringify(Q.getp(P, p.path)) !== JSON.stringify(Q.getp(Q.P0, p.path))).map((p) => ({ path: p.path, name: Q.pname(p.path), was: Q.getp(Q.P0, p.path), now: Q.getp(P, p.path) }));
console.log(`кандидат: ${ch.map((x) => `${x.name} ${x.was} → ${x.now}`).join('; ')}`);
const e = Q.eq(P, ['sel', 'ex', 'rnd', 'n100', 'mine']); const LS = Q.compile(P);
console.log(`список: ${e.list} правил (combo8 списком ${Q.S8.rules.length}, компилятор combo8 ${Q.compile(Q.P0).rules.length}); расхождение список ↔ мини + политика: ${e.mx.toExponential(2)}`);
const S = Q.miniOf(P), pol = Q.polOf(P);
const R = Q.evAll(S, pol), h = Q.hold(R), RS = Q.Z.sum(R), B = Q.base();
console.log(`медианы отбор/экз/50сл/100н: combo8 ${['sel', 'ex', 'rnd', 'n100'].map((g) => Math.round(B.RS[g].all.med)).join(' / ')} → ${['sel', 'ex', 'rnd', 'n100'].map((g) => Math.round(RS[g].all.med)).join(' / ')}`);
console.log(`к combo8: ${h.s}`);
console.log(`  100 новых по сегментам: ${['big', 'alt', 'meme'].map((s) => `${s} ${Q.sg(h.n100seg[s].m)} ${h.n100seg[s].u}/${h.n100seg[s].d}`).join(', ')}`);
const J = Q.JP(P), J23 = Q.JP23(P); console.log(`подбор: J ${Q.sg(J.j)} ${J.u}/${J.d}, J23 ${Q.sg(J23.j)} ${J23.u}/${J23.d}`);
const eps = {};
for (const k of Object.keys(Q.EPSW)) { const hw = Q.holdP(P, Q.winOf(k)); eps[k] = hw; console.log(`  без эпизода ${k}: ${hw.s}`); }
const e0 = Q.eff(Q.S8, Q.polW), e1 = Q.eff(S, pol);
console.log(`эффективность combo8: ${Q.effTxt(e0)}`); console.log(`эффективность кандидата: ${Q.effTxt(e1)}`);
const dd = e1.rows.map((r, i) => r.mdd - e0.rows[i].mdd); console.log(`  просадка счёта по монетам: глубже у ${dd.filter((x) => x > 0.05).length}, мельче у ${dd.filter((x) => x < -0.05).length} (из ${dd.length}); средняя разница ${Q.sg(dd.reduce((s, x) => s + x, 0) / dd.length)} п.п.`);
const M = Q.mine(P); console.log(`монеты пользователя (итог к DCA %, вся история, худший из сдвигов 0/1; combo8 → кандидат): ${Q.mineTxt(M)}`);
// правила для маржи: копии правил «дна» (страх < 10, волна OI) с c8_nbuy — явная группа 1 (как found/c8-best.json)
const strip = (L) => L.rules.map(({ act, conds }) => { const b = conds.filter((c) => !['c8_nbuy', 'meme', 'agau30', 'age'].includes(c.ind)); const u = conds.some((c) => c.ind === 'c8_nbuy'); const g = u && b.length === 1 && ((b[0].ind === 'fng' && b[0].op === '<' && b[0].v === 10) || (b[0].ind === 'oidd30' && b[0].op === '<' && b[0].v === -28)) && !conds.some((c) => c.ind === 'agau30');
  return g ? { act, conds, grp: 1 } : { act, conds }; });
const c8r = require('./found/combo8-draft.json').rules.map(({ act, conds, grp }) => (grp ? { act, conds, grp } : { act, conds }));
fs.writeFileSync(Q.LOG + 'margin_rules.json', JSON.stringify({ combo8: c8r, c9o: strip(LS) }));
// сейчас: последний день стенда
const BT = Q.C.BY.BTC, jb = BT.n - 1, day = Q.L.day;
const now = { day: day(BT.t[jb]), op_dvp: BT.ind.op_dvp[jb], fng: BT.ind.fng[jb], btcath: BT.ind.btcath[jb] };
console.log(`сейчас (${now.day}): перцентиль DVOL BTC за год ${(+now.op_dvp).toFixed(2)} (К-D действует при < ${P.kd.t}), BTC от максимума −${(+now.btcath).toFixed(1)}%, страх ${now.fng}`);
const hvNow = [...Q.MINE.map((nm) => [nm, Q.C.BY[nm]]), ['LIT*', Q.lit()]].filter(([, X]) => X).map(([nm, X]) => { const j = X.n - 1; return `${nm} hvv ${Math.round(X.ind.hvv ? X.ind.hvv[j] : NaN)}${X.ind.isbig[j] > 0.5 ? ' (крупная)' : ''}`; });
console.log(`  волатильность 180 дн монет пользователя: ${hvNow.join(', ')}`);
fs.writeFileSync(Q.LOG + 'r10.json', JSON.stringify({ P, changes: ch, eq: e, rules: LS.rules.map(({ act, conds }) => ({ act, conds })), margin: strip(LS), hold: { s: h.s, exrnd: h.exrnd, ex: h.ex, rnd: h.rnd, seg: h.seg, n100: h.n100, n100seg: h.n100seg, h2: h.h2, h2med: h.h2med, m81: h.m81, strict: h.strict, strictAll: h.strictAll, sel: h.sel, all3: h.all3, ok: h.ok },
  med: { c8: ['sel', 'ex', 'rnd', 'n100'].map((g) => Math.round(B.RS[g].all.med)), x: ['sel', 'ex', 'rnd', 'n100'].map((g) => Math.round(RS[g].all.med)) }, J: J.j, J23: J23.j,
  eps: Object.fromEntries(Object.entries(eps).map(([k, v]) => [k, v.s])), eff: { c8: { res: e0.res, px: e0.px, mdd: e0.mdd, mddMean: e0.mddMean, trades: e0.trades }, x: { res: e1.res, px: e1.px, mdd: e1.mdd, mddMean: e1.mddMean, trades: e1.trades } }, mine: M, now }));
