/* c10b круг 6: проверка стенда синтетических историй (план из одного блока = реальная история) и время одного синтетического прогона. Лог scratchpad/c10b/r6.txt */
const B = require('./c10b_lib.js'), { L, P, MX, V, pol, BY } = B; const BT = require('./c10b_boot.js');
B.tee('r6');
const COINS = [...B.G3, 'n100'].flatMap((g) => L.G[g]);
const INDS = BT.needInds(Object.values(V));
const t0 = BY.BTC.t[0], t1 = Math.max(...COINS.map((X) => X.t[X.n - 1]));
console.log(`монет ${COINS.length}; индикаторов в синтетике ${INDS.length}; календарь блоков ${L.day(t0)} … ${L.day(t1)} (${t1 - t0 + 1} дн)`);
let mx = 0, n = 0, wst = '';
const tA = Math.min(...COINS.map((X) => X.t[0])), one = [[tA, t1 - tA + 1]]; // для проверки — от самой ранней монеты
for (const X of COINS) { const Y = BT.synth(X, one, INDS); for (const nm of ['c6', 'c8']) for (const lag of [0, 1]) { const a = P.edge(X, V[nm], lag, 'full', false, pol).e, b = P.edge(Y, V[nm], lag, 'full', false, pol).e; const d = Math.abs(Math.log1p(a / 100) - Math.log1p(b / 100)); n++; if (d > mx) { mx = d; wst = X.name + ' ' + nm; } } }
console.log(`план из одного блока: ${n} прогонов, наибольшее расхождение лога ${mx.toExponential(2)} ${wst}`);
// время одного синтетического прогона
const pl = BT.plan(1, t0, t1, t1 - t0 + 1); console.log('план seed 1: блоков ' + pl.length + ', первые: ' + pl.slice(0, 5).map(([a, l]) => L.day(a) + '+' + l).join(', '));
let tm = Date.now(); const YS = COINS.map((X) => BT.synth(X, pl, INDS)).filter((Y) => Y && Y.n > 400); console.log(`синтетика ${YS.length} монет (n > 400): ${(Date.now() - tm) / 1000} с; длины: мин ${Math.min(...YS.map((Y) => Y.n))} мед ${YS.map((Y) => Y.n).sort((a, b) => a - b)[YS.length >> 1]}`);
tm = Date.now(); let s = 0; for (const Y of YS) s += Math.log1p(Math.min(P.edge(Y, V.c8, 0, 'full', false, pol).e, P.edge(Y, V.c8, 1, 'full', false, pol).e) / 100);
console.log(`combo8 на синтетике: средний лог к DCA ${(s / YS.length).toFixed(3)}; время ${(Date.now() - tm) / 1000} с`);
tm = Date.now(); s = 0; for (const Y of YS) s += Math.log1p(Math.min(MX.edgeMix(Y, [V.c6, V.c7, V.c8], 0, 'full', pol).e, MX.edgeMix(Y, [V.c6, V.c7, V.c8], 1, 'full', pol).e) / 100);
console.log(`среднее 6+7+8 на синтетике: ${(s / YS.length).toFixed(3)}; время ${(Date.now() - tm) / 1000} с`);
let r = 0; for (const X of COINS.filter((X) => X.n > 400)) r += Math.log1p(Math.min(P.edge(X, V.c8, 0, 'full', false, pol).e, P.edge(X, V.c8, 1, 'full', false, pol).e) / 100);
console.log(`combo8 на реальной истории (те же монеты, n > 400): ${(r / COINS.filter((X) => X.n > 400).length).toFixed(3)}`);
