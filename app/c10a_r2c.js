/* c10a круг 2 (контроль): «задержка продажи на d дней без опциона» (колл с недостижимым страйком, fill) против покрытого колла ATM с доделкой продажи спотом; консервативная цена. */
const A = require('./c10a_lib.js'); require('./c10a_cal_apply.js')(A);
for (const phi of [0.25, 0.5, 1]) for (const d of [3, 7]) console.log(A.line(`задержка φ${phi} ${d}д (контроль)`, A.delta(A.mkOpt({ cc: { phi, m: 10, d, fill: 1 } }))));
for (const phi of [0.5]) for (const d of [1, 2, 3]) console.log(A.line(`cc+fill φ${phi} ATM ${d}д`, A.delta(A.mkOpt({ cc: { phi, m: 0, d, fill: 1 } }))));
console.log(A.line('cc+fill φ0.5 ATM 3д cons', A.delta(A.mkOpt({ cc: { phi: 0.5, m: 0, d: 3, fill: 1 } }, 'cons'))));
