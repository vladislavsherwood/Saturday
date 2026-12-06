/* c18, круг 4: проверка точки, записанной до проверки: A — «BTC за 30 дн > 20%, депозит в резерв, каждый день условия» (соседи 15% / 25%);
   справочно B — «combo8 покупает BTC (a > 1), в резерв» (лучший «на просадке» по П4, но П5 ✗ уже на подборе). node app/c18_r4.js; лог scratchpad/c18/r4.txt */
const L = require('./c18_lib.js'); L.tee('r4'); const K = require('./c18_chk.js');
const { bInd, sigA, C } = L; const BTCX = C.BY.BTC;
const r30 = (t) => bInd('btcr30', t);
let nv = 0;
K.chk('A: BTC 30д > 20%', (t) => r30(t) > 20, 'res'); nv++;
K.chk('A−: BTC 30д > 15%', (t) => r30(t) > 15, 'res', { lag1: false }); nv++;
K.chk('A+: BTC 30д > 25%', (t) => r30(t) > 25, 'res', { lag1: false }); nv++;
K.chk('B: combo8 покупает BTC', (t) => sigA(BTCX, t) > 1, 'res', { lag1: false }); nv++;
console.log(`вариантов: ${nv}`);
