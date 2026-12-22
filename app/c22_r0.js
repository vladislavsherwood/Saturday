/* c22 круг 0: данные и база на свежих ценах (по 21.12.2026). Состав групп, чистка, база F75p и combo8 (абсолютные числа и к F75p), монеты пользователя. */
const B = require('./c22_lib.js'); B.tee('r0');
const { L, C, P, PF, sg, F75p, POLU } = B;
const day = (t) => new Date(t * 864e5).toISOString().slice(0, 10);
for (const g of ['sel', 'ex', 'rnd', 'n100', 'mine']) { const A = L.G[g] || []; const last = A.map((X) => X.t[X.n - 1]); console.log(`${g}: ${A.length} монет (после чистки), последний день ${day(Math.max(...last))}, монет до него ${last.filter((t) => t === Math.max(...last)).length}`); }
console.log('исключено чисткой:', B.CLEAN.excluded.length, B.CLEAN.excluded.map((e) => e.name + '/' + e.grp).join(' '));
console.log('LIT:', B.LIT.n, 'дн', day(B.LIT.t[0]), '…', day(B.LIT.t[B.LIT.n - 1]));
console.log('пользователь:', PF.USER.map((u) => `${u.X.name}×${u.w} ${day(u.X.t[0])}…${day(u.X.t[u.X.n - 1])}`).join(', '));
let t = Date.now(); const a = B.scr('F75p (к себе)', F75p); console.log('с', (Date.now() - t) / 1000);
const { BS } = P.baseline(); console.log('стенд F75p: медианы к DCA, % — отбор', BS.sel.all.med.toFixed(0), 'экзамен', BS.ex.all.med.toFixed(0), '50 сл.', BS.rnd.all.med.toFixed(0));
t = Date.now(); const b = B.scr('combo8 (POLU) к F75p', POLU); console.log('с', (Date.now() - t) / 1000);
const sF = PF.summ(B.pfBase(F75p)), s8 = PF.summ(B.pfBase(POLU));
const fm = (s) => `медиана ${s.med.toFixed(3)} (×${Math.exp(s.med).toFixed(2)}), p10 ${s.p10.toFixed(3)} (×${Math.exp(s.p10).toFixed(2)}), h1 ${s.h1.toFixed(3)}, h2 ${s.h2.toFixed(3)}, стартов ${s.n}`;
console.log('портфель F75p:', fm(sF)); console.log('портфель combo8:', fm(s8));
console.log('монеты пользователя (Δ combo8 к F75p):', B.mineTxt(B.mine(POLU)));
console.log('монеты пользователя F75p (лог к DCA):', B.mine(F75p).map((r) => `${r.nm} ${B.L1(r.b).toFixed(3)}`).join(', '));
// последние 60 дней: доля резерва у монет пользователя (F75p, сдвиг 0, старт 2018-01-01)
const r = B.PT.port(PF.USER, C.mini, F75p, { t0: PF.SF[0], lag: 0 }); console.log('портфель старт 2018-01-01: стоимость/вложено', (r.val / r.inv).toFixed(2), r.per.map((x) => `${x.name} ${(x.val / x.inv).toFixed(2)}`).join(', '));
